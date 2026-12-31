import {mkdtempSync,writeFileSync,rmSync,rmdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {homedir,tmpdir} from 'node:os';
import {join} from 'node:path';
if(!process.env.MONGODB_URI)throw Error('Set MONGODB_URI before running a backup.');
const dir=mkdtempSync(join(tmpdir(),'reyalo-backup-'));
const config=join(dir,'config.yml');
const target=join(homedir(),'reyalo-'+Date.now()+'.archive.gz');
try{
  writeFileSync(config,'uri: '+JSON.stringify(process.env.MONGODB_URI),{mode:0o600});
  const r=spawnSync('mongodump',['--config='+config,'--gzip','--archive='+target],{windowsHide:true,stdio:'ignore'});
  if(r.status!==0)throw Error('Backup failed. Check mongodump and database access.');
  console.log('Confidential backup stored at '+target);
}finally{rmSync(config,{force:true});rmdirSync(dir)}
