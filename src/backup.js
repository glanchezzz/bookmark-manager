import {validateLibrary} from './domain.js';
export const MAX_BACKUP_BYTES=4*1024*1024;
function size(text){if(typeof text!=='string')throw new Error('Backup must be JSON text.');if(new TextEncoder().encode(text).byteLength>MAX_BACKUP_BYTES)throw new Error('Backup exceeds the 4 MiB limit.');}
export function createBackup(input){const text=JSON.stringify({version:1,library:validateLibrary(input)},null,2);size(text);return text;}
export function parseBackup(text,input){
 size(text);let data;try{data=JSON.parse(text);}catch{throw new Error('Backup is not valid JSON.');}
 if(!data||typeof data!=='object'||Array.isArray(data)||data.version!==1)throw new Error('Unsupported backup format or version.');
 const incoming=validateLibrary(data.library),current=validateLibrary(input);
 function merge(saved,imported){
  const records=[...saved],byId=new Map(saved.map(record=>[record.id,record])),conflicts=[];let added=0,skipped=0;
  for(const record of imported){const previous=byId.get(record.id);if(previous){skipped++;if(JSON.stringify(previous)!==JSON.stringify(record))conflicts.push(record.id);}else{records.push(record);byId.set(record.id,record);added++;}}
  return {records,conflicts,added,skipped};
 }
 const collections=merge(current.collections,incoming.collections),bookmarks=merge(current.bookmarks,incoming.bookmarks);
 const library=validateLibrary({version:1,collections:collections.records,bookmarks:bookmarks.records});
 return {library,addedCollections:collections.added,skippedCollections:collections.skipped,addedBookmarks:bookmarks.added,skippedBookmarks:bookmarks.skipped,collectionConflicts:collections.conflicts,bookmarkConflicts:bookmarks.conflicts};
}
