import {generateVAPIDKeys} from 'web-push';
import {writeFileSync,readFileSync,appendFileSync} from 'node:fs';
if(process.argv.includes('--local')&&/^\s*(VAPID_PRIVATE_KEY|NEXT_PUBLIC_VAPID_KEY|VAPID_CONTACT)=/m.test(readFileSync('.env','utf8')))throw Error('Local push settings already present');
const keys=generateVAPIDKeys();
writeFileSync('.env.push','NEXT_PUBLIC_VAPID_KEY='+keys.publicKey+'\nVAPID_PRIVATE_KEY='+keys.privateKey+'\nVAPID_CONTACT=https://www.reyalomarket.in\n',{flag:'wx',mode:0o600});
if(process.argv.includes('--local'))appendFileSync('.env','\n'+readFileSync('.env.push','utf8'));
console.log('Private settings written to .env.push. Copy into deployment environment variables before building.');
