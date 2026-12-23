const fs=require('fs'),path=require('path');
const root=__dirname,icon=fs.readFileSync(path.join(root,'assets','favicon-32.png'));
const header=Buffer.alloc(22);header.writeUInt16LE(0,0);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header.writeUInt8(32,6);header.writeUInt8(32,7);header.writeUInt8(0,8);header.writeUInt8(0,9);header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(icon.length,14);header.writeUInt32LE(22,18);
fs.writeFileSync(path.join(root,'favicon.ico'),Buffer.concat([header,icon]));
fs.writeFileSync(path.join(root,'favicon.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#591C2B"/><image href="data:image/png;base64,${icon.toString('base64')}" x="4" y="4" width="56" height="56"/></svg>`);
console.log('Generated favicon.ico and favicon.svg from the logo-derived symbol.');
