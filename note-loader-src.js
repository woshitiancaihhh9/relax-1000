// Reconstruct locally hosted renderer assets; works without CDN or runtime dependencies.
import { ungzip } from 'pako';
const script=document.currentScript;
const base=script.src;
const version=new URL(base).search;
async function loadAsset(name,count){
 const parts=await Promise.all(Array.from({length:count},(_,i)=>fetch(new URL('note-assets/'+name+'.'+String(i).padStart(2,'0')+'.part'+version,base)).then(r=>{if(!r.ok)throw Error('Unable to load note assets');return r.text()})));
 const binary=atob(parts.join(''));const bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return ungzip(bytes,{to:'string'});
}
Promise.all([loadAsset('note-renderer.js',3),loadAsset('note-renderer.css',6)]).then(([js,css])=>{
 const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
 const runner=document.createElement('script');runner.textContent=js;document.head.appendChild(runner);runner.remove();
 if(!window.RxNotes)throw Error('Note renderer failed');
 window.dispatchEvent(new Event('rx-note-renderer-ready'));
}).catch(()=>window.dispatchEvent(new Event('rx-note-renderer-error')));
