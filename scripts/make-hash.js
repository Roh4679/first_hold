// 비밀번호를 salt + scrypt 해시로 바꾼다. 원문은 어디에도 저장하지 않는다.
// 사용법: node scripts/make-hash.js <비밀번호>  → 출력값을 data/seed.json의 users에 넣는다
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

async function makeHash(password, salt = crypto.randomBytes(16).toString('hex')) {
  const passwordHash = (await scrypt(password, salt, 64)).toString('hex');
  return { salt, passwordHash };
}

module.exports = makeHash;

if (require.main === module) {
  const password = process.argv[2];
  if (!password) {
    console.error('사용법: node scripts/make-hash.js <비밀번호>');
    process.exit(1);
  }
  makeHash(password).then((result) => console.log(JSON.stringify(result, null, 2)));
}
