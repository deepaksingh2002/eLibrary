const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { chapterSource, cacheScope, bookFilter } = require('../dist/services/studyScope')
const { ocrPdfPages } = require('../dist/ocr/ocrService')
const { resumePage, percentRead } = require('../../client/lib/readingPosition.ts')
const { _testable } = require('../dist/services/langchainPdfService')
const { ReadingProgress } = require('../dist/models/ReadingProgress')
const ranges = [{ number: 2, title: 'Search', startPage: 2, endPage: 2 }]
const pages = [{ pageNumber: 1, text: 'Data transfer' }, { pageNumber: 2, text: 'Binary search requires a sorted list. '.repeat(8) }]
test('only selected pages enter the quiz', () => {
  assert.equal(chapterSource(pages,ranges,'2').text, pages[1].text.trim())
})
test('invalid chapters never fall back', () => {
  for (const key of ['1','99','2junk']) assert.throws(() => chapterSource(pages,ranges,key), {statusCode:422})
})
test('empty chapter refuses generation', () => assert.throws(() => chapterSource([pages[0]],ranges,'2'), {statusCode:422}))
test('cache distinguishes chapter, count and document updates', () => {
  const scopes = [cacheScope({},5,'1'),cacheScope({},10,'1'),cacheScope({},5,'2'),cacheScope({updatedAt:new Date(0)},5,'1')]
  assert.equal(new Set(scopes).size,4)
})
test('publication checks differ by role and exclude deletions', () => {
  assert.equal(bookFilter('id','user').status,'published')
  assert.equal(bookFilter('id','admin').status,undefined)
  assert.equal(bookFilter('id','admin').isDeleted,false)
})
test('exact and legacy reader positions', () => {
  assert.equal(resumePage(500,25,123),123)
  assert.equal(resumePage(500,25),125)
  assert.equal(resumePage(500,100),500)
  assert.equal(resumePage(50,0,123),50)
  assert.equal(resumePage(500,0),1)
  assert.ok(percentRead(499,500)<100)
  assert.equal(percentRead(500,500),100)
})
test('progress schema stores a valid page', async () => {
  const entry = new ReadingProgress({lastPage:123})
  assert.equal(entry.lastPage,123)
  entry.lastPage = 0
  await assert.rejects(entry.validate(['lastPage']))
})
test('MCQ requires a source quote and four distinct options', () => {
  const source = 'Binary search requires a sorted list to locate an element efficiently.'
  const question = { question:'What does binary search require to locate an element efficiently?', options:{A:'a sorted list',B:'a tree',C:'an image',D:'a graph'}, correct:'A', explanation:source, source_quote:source }
  const verify = q => _testable.verifyMCQAnswers([q],source)
  assert.equal(verify(question)[0]?.sourceQuote,source)
  assert.equal(verify({...question, source_quote:'This is a completely unrelated sentence.'}).length,0)
  assert.equal(verify({...question, options:{...question.options,D:'a tree'}}).length,0)
})
test('real OCR retains the requested physical page number',async () => {
  const bytes = require('node:fs').readFileSync(path.join(__dirname,'mixed.pdf'))
  const pages = await ocrPdfPages(bytes,2,{pageNumbers:[2],language:'eng'})
  assert.deepEqual(pages.failedPages,[])
  assert.equal(pages[0].pageNumber,2)
  assert.match(pages[0].text,/sorted list/i)
})
test('HTTP access uses current database role before consulting cached content',async t => {
  process.env.JWT_ACCESS_SECRET = require('node:crypto').randomBytes(32).toString('hex')
  const app = require('../dist/app').default
  const server = app.listen(0,'127.0.0.1')
  await require('node:events').once(server,'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:'+server.address().port
  const id = 'a'.repeat(24)
  const token = require('jsonwebtoken').sign({id,role:'admin'},process.env.JWT_ACCESS_SECRET)
  const auth = { headers: { authorization:'Bearer '+token } }
  const endpoint = url+'/api/ai-study/'+id+'/mcq'
  assert.equal((await fetch(url+'/health')).status,200)
  assert.equal((await fetch(endpoint)).status,401)
  let role = null
  const query = value => ({select(){return this},lean:async()=>value})
  t.mock.method(require('../dist/models/User').User,'findOne',()=>query(role && {role}))
  assert.equal((await fetch(endpoint,auth)).status,401)
  role = 'user'
  const books = t.mock.method(require('../dist/models/Book').Book,'findOne',()=>query(null))
  const cache = t.mock.method(require('../dist/models/AIStudyCache').default,'findOne',()=>query(null))
  assert.equal((await fetch(endpoint+'?chapter=2x',auth)).status,400)
  assert.equal((await fetch(endpoint,auth)).status,404)
  assert.equal(books.mock.calls[0].arguments[0].status,'published')
  assert.equal(cache.mock.callCount(),0)
})
test('quiz service maps evidence to physical pages and rejects off-page evidence', async t => {
  const pdf = require('../dist/services/langchainPdfService')
  const {generateMCQQuestions} = require('../dist/services/aiStudyService')
  const doc = {title:'Test',author:'Author',genre:'Study',pdfUrl:'example'}
  const input = [{pageNumber:1,text:'Data transfer across the network. '.repeat(12)},pages[1]]
  t.mock.method(pdf,'loadBookPDFPages',async()=>({success:true,pages:input,totalPages:2,chapters:[
    {chapter:'Networks',startPage:1,endPage:1},{chapter:'Search',startPage:2,endPage:2}
  ]}))
  t.mock.method(pdf,'sanitizeChapterRanges',ranges=>ranges)
  t.mock.method(pdf,'generateMCQ',async text=>{
    assert.ok(!text.includes('network'))
    return {questions:[{sourceQuote:'Binary search requires a sorted list.'},{sourceQuote:'Data transfer across the network.'}],fallbackUsed:false}
  })
  const result = await generateMCQQuestions(doc,5,'2')
  assert.deepEqual(result.questions.map(q=>q.sourcePage),[2])
  await assert.rejects(generateMCQQuestions(doc,5,'3'),{statusCode:422})
})
test('pipeline processes a mixed PDF once for overlapping requests',async t=>{
  const axios = require('axios')
  const {processBookPdf} = require('../dist/services/pdfPipelineService')
  const read = t.mock.method(axios,'get',async()=>({data:require('node:fs').readFileSync(path.join(__dirname,'mixed.pdf'))}))
  const [first,second] = await Promise.all([processBookPdf('fixture','Demo'),processBookPdf('fixture','Demo')])
  assert.equal(read.mock.callCount(),1)
  assert.equal(first.success,true)
  assert.equal(first.usedOcr,true)
  assert.equal(first.source,'mixed')
  assert.match(first.pages[0].text,/transport protocol/i)
  assert.match(second.pages[1].text,/binary search/i)
})
