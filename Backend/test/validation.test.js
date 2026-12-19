import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateComparisonInput } from '../src/utils/validators.js';

const PDF = 'application/pdf';
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const fakeFile = (originalname, mimetype, size = 1000) => ({
  originalname,
  mimetype,
  size,
  buffer: Buffer.from('x'),
});

const resume = fakeFile('resume.pdf', PDF);
const longJdText = 'We are hiring a React developer. '.repeat(10); // ~330 chars

describe('validateComparisonInput', () => {
  test('rejects when no JD is given', () => {
    const result = validateComparisonInput({ resumeFile: [resume] }, {});
    assert.match(result.error, /job description/i);
  });

  test('rejects when no resume is given', () => {
    const result = validateComparisonInput({}, { jdText: longJdText });
    assert.match(result.error, /resume/i);
  });

  test('accepts pasted JD text with a resume', () => {
    const result = validateComparisonInput({ resumeFile: [resume] }, { jdText: longJdText });
    assert.equal(result.error, undefined);
    assert.equal(result.jdSource, 'text');
    assert.equal(result.jdText, longJdText.trim());
  });

  test('when both JD inputs are given, the uploaded file wins', () => {
    const jdFile = fakeFile('jd.docx', DOCX);
    const result = validateComparisonInput({ jdFile: [jdFile], resumeFile: [resume] }, { jdText: longJdText });
    assert.equal(result.error, undefined);
    assert.equal(result.jdSource, 'file');
    assert.equal(result.jdFile, jdFile);
    assert.equal(result.jdText, null);
  });

  test('rejects JD text that is too short', () => {
    const result = validateComparisonInput({ resumeFile: [resume] }, { jdText: 'Too short' });
    assert.match(result.error, /200/);
  });

  test('rejects a wrong resume file type (TXT resume)', () => {
    const txtResume = fakeFile('resume.txt', 'text/plain');
    const result = validateComparisonInput({ resumeFile: [txtResume] }, { jdText: longJdText });
    assert.match(result.error, /Resume must be a PDF, DOCX file/);
  });

  test('rejects a file whose extension and MIME type do not agree', () => {
    const fake = fakeFile('resume.pdf', 'image/png');
    const result = validateComparisonInput({ resumeFile: [fake] }, { jdText: longJdText });
    assert.ok(result.error);
  });

  test('rejects a wrong JD file type (image)', () => {
    const image = fakeFile('jd.png', 'image/png');
    const result = validateComparisonInput({ jdFile: [image], resumeFile: [resume] }, {});
    assert.match(result.error, /Job description must be/);
  });

  test('accepts a TXT job description file', () => {
    const txt = fakeFile('jd.txt', 'text/plain');
    const result = validateComparisonInput({ jdFile: [txt], resumeFile: [resume] }, {});
    assert.equal(result.error, undefined);
  });

  test('rejects files over 5 MB', () => {
    const big = fakeFile('resume.pdf', PDF, 6 * 1024 * 1024);
    const result = validateComparisonInput({ resumeFile: [big] }, { jdText: longJdText });
    assert.match(result.error, /5 MB/);
  });
});

describe('validateComparisonInput with a saved JD or resume', () => {
  const savedId = '665f1c2b9a1b2c3d4e5f6a7b';

  test('accepts a saved JD with a new resume', () => {
    const result = validateComparisonInput({ resumeFile: [resume] }, { jdFromId: savedId });
    assert.equal(result.error, undefined);
    assert.equal(result.jdFromId, savedId);
    assert.equal(result.resumeFile, resume);
  });

  test('accepts a saved resume with a new JD', () => {
    const result = validateComparisonInput({}, { jdText: longJdText, resumeFromId: savedId });
    assert.equal(result.error, undefined);
    assert.equal(result.resumeFromId, savedId);
    assert.equal(result.jdSource, 'text');
  });

  test('accepts a saved JD and a saved resume together', () => {
    const otherId = '665f1c2b9a1b2c3d4e5f6a7c';
    const result = validateComparisonInput({}, { jdFromId: savedId, resumeFromId: otherId });
    assert.equal(result.error, undefined);
    assert.equal(result.jdFromId, savedId);
    assert.equal(result.resumeFromId, otherId);
    assert.equal(result.jdFile, null);
    assert.equal(result.resumeFile, null);
  });

  test('rejects a saved JD with no resume at all', () => {
    const result = validateComparisonInput({}, { jdFromId: savedId });
    assert.match(result.error, /resume/i);
  });

  test('a new JD wins over a saved one', () => {
    const result = validateComparisonInput({ resumeFile: [resume] }, { jdText: longJdText, jdFromId: savedId });
    assert.equal(result.jdFromId, null);
    assert.equal(result.jdSource, 'text');
  });

  test('a new resume wins over a saved one', () => {
    const result = validateComparisonInput({ resumeFile: [resume] }, { jdText: longJdText, resumeFromId: savedId });
    assert.equal(result.resumeFromId, null);
    assert.equal(result.resumeFile, resume);
  });

  test('still checks the type of a new resume used with a saved JD', () => {
    const bad = fakeFile('resume.txt', 'text/plain');
    const result = validateComparisonInput({ resumeFile: [bad] }, { jdFromId: savedId });
    assert.match(result.error, /resume must be/i);
  });
});
