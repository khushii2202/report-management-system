const fs = require('fs');
const pdfParse = require('pdf-parse');

async function run() {
  const buf = fs.readFileSync('test.pdf');
  const data = await pdfParse(buf);
  console.log(data.numpages);
}
run().catch(console.error);
