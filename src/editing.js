import {validateLibrary} from './domain.js';
const stamp='2000-01-01T00:00:00.000Z';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function bookmarkBase(bookmark){
 if(!bookmark||typeof bookmark!=='object')throw new Error('Original bookmark fields are required.');
 const collectionId=bookmark.collectionId;
 const projected=validateLibrary({version:1,collections:collectionId===null?[]:[{id:collectionId,name:'Validation collection'}],bookmarks:[{id:'validation',title:bookmark.title,url:bookmark.url,notes:bookmark.notes,tags:bookmark.tags,collectionId,read:false,archived:false,favorite:false,createdAt:stamp,updatedAt:stamp}]}).bookmarks[0];
 return {title:projected.title,url:projected.url,notes:projected.notes,tags:projected.tags,collectionId:projected.collectionId};
}
export function editBookmark(input,id,changes,original,at){
 const library=validateLibrary(input),current=library.bookmarks.find(bookmark=>bookmark.id===id);
 if(!current)throw new Error('Bookmark no longer exists.');
 const before=bookmarkBase(current);
 if(!equal(before,bookmarkBase(original)))throw new Error('Bookmark fields changed since editing began. Preserve your draft and reopen it.');
 if(!changes||typeof changes!=='object'||Array.isArray(changes))throw new Error('Invalid bookmark changes.');
 const selected={...before};for(const key of Object.keys(before))if(Object.hasOwn(changes,key))selected[key]=changes[key];
 const after=bookmarkBase(selected);if(equal(before,after))throw new Error('Change at least one bookmark field.');
 if(typeof at!=='string'||at<current.updatedAt)throw new Error('Edits must be chronological.');
 return validateLibrary({...library,bookmarks:library.bookmarks.map(bookmark=>bookmark.id===id?{...bookmark,...after,updatedAt:at}:bookmark)});
}
export function renameCollection(input,id,name,originalName){
 const library=validateLibrary(input),current=library.collections.find(collection=>collection.id===id);
 if(!current)throw new Error('Collection no longer exists.');
 if(typeof originalName!=='string'||originalName.length>60||originalName.trim()!==current.name)throw new Error('Collection name changed since editing began.');
 if(typeof name!=='string'||!name.trim()||name.length>60)throw new Error('Collection name must contain 1–60 characters.');
 if(name.trim()===current.name)throw new Error('Change the collection name.');
 return validateLibrary({...library,collections:library.collections.map(collection=>collection.id===id?{...collection,name}:collection)});
}
