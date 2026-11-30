// Keep complete, current source available alongside the GPL cockpit assets.
// Dependency-free ZIP writer; deliberately whitelist release files, not cwd.
import fs from 'node:fs';
import path from 'node:path';
import {deflateRawSync} from 'node:zlib';

const root=process.cwd();
const entries=[];
function collect(relative){
  const absolute=path.join(root,relative);
  if(fs.statSync(absolute).isDirectory()){
    for(const name of fs.readdirSync(absolute).sort())collect(`${relative}/${name}`);
  }else entries.push(relative);
}
for(const item of ['src','tests','third_party','tools','licenses','docs','public/assets',
  'README.md','MODEL-LICENSES.md','package.json','pnpm-lock.yaml','pnpm-workspace.yaml',
  'index.html','tsconfig.json','vite.config.ts','vercel.json','.nvmrc','.gitignore',
  '.vercelignore','public/LICENSES.txt'])collect(item);

const table=Array.from({length:256},(_,n)=>{
  for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;
  return n>>>0;
});
function crc32(buffer){
  let crc=0xffffffff;
  for(const b of buffer)crc=table[(crc^b)&255]^(crc>>>8);
  return (crc^0xffffffff)>>>0;
}
const local=[],central=[];let offset=0;
for(const relative of entries.sort()){
  const name=Buffer.from(`FlightLab/${relative}`);
  const data=fs.readFileSync(path.join(root,relative));
  const compressed=deflateRawSync(data,{level:6});
  const crc=crc32(data);
  const header=Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);
  header.writeUInt16LE(0x800,6);header.writeUInt16LE(8,8);
  header.writeUInt16LE(0x2821,12); // 2000-01-01: deterministic archive timestamp.
  header.writeUInt32LE(crc,14);header.writeUInt32LE(compressed.length,18);
  header.writeUInt32LE(data.length,22);header.writeUInt16LE(name.length,26);
  const directory=Buffer.alloc(46);
  directory.writeUInt32LE(0x02014b50);directory.writeUInt16LE(20,4);
  directory.writeUInt16LE(20,6);directory.writeUInt16LE(0x800,8);
  directory.writeUInt16LE(8,10);directory.writeUInt16LE(0x2821,14);
  directory.writeUInt32LE(crc,16);directory.writeUInt32LE(compressed.length,20);
  directory.writeUInt32LE(data.length,24);directory.writeUInt16LE(name.length,28);
  directory.writeUInt32LE(offset,42);
  local.push(header,name,compressed);central.push(directory,name);
  offset+=header.length+name.length+compressed.length;
}
const directory=Buffer.concat(central),end=Buffer.alloc(22);
end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);
end.writeUInt16LE(entries.length,10);end.writeUInt32LE(directory.length,12);
end.writeUInt32LE(offset,16);
const destination=path.join(root,'public/source/FlightLab-source.zip');
fs.mkdirSync(path.dirname(destination),{recursive:true});
fs.writeFileSync(destination,Buffer.concat([...local,directory,end]));
console.log(`Corresponding source: ${entries.length} files -> public/source/FlightLab-source.zip`);
