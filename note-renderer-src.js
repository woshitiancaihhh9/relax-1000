import MarkdownIt from 'markdown-it';
import katex from 'katex';
const md = new MarkdownIt({html:false,breaks:true,linkify:false});
// Math is recognized before Markdown's backslash and emphasis rules.
md.inline.ruler.before('escape','rx-math', function(s,silent){
  let i=s.pos, src=s.src, open='', close='', display=false;
  if(src.startsWith('$$',i)){open='$$';close='$$';display=true;}
  else if(src[i]==='$'){open='$';close='$';}
  else if(src.startsWith('\\(',i)){open='\\(';close='\\)';}
  else if(src.startsWith('\\[',i)){open='\\[';close='\\]';display=true;}
  else return false;
  let j=i+open.length;
  for(;j<src.length;j++){
    if(src.startsWith(close,j)){
      let slashes=0;for(let k=j-1;k>=0&&src[k]==='\\';k--)slashes++;
      if(close[0]!=='\\' && slashes%2)continue;
      if(j===i+open.length)return false;
      if(!silent){let t=s.push('rx_math','',0);t.content=src.slice(i+open.length,j);t.meta={display};}
      s.pos=j+close.length;return true;
    }
  }
  return false;
});
md.renderer.rules.rx_math=(tokens,i)=>katex.renderToString(tokens[i].content,{output:'htmlAndMathml',displayMode:tokens[i].meta.display,throwOnError:false,trust:false,strict:'ignore'});
md.block.ruler.before('fence','rx_math_block',function(s,start,end,silent){
  let line=s.src.slice(s.bMarks[start]+s.tShift[start],s.eMarks[start]);
  if(!/^\$\$\s*$/.test(line))return false;
  let next=start+1;while(next<end && !/^\s*\$\$\s*$/.test(s.src.slice(s.bMarks[next],s.eMarks[next])))next++;
  if(next===end)return false;if(silent)return true;
  let t=s.push('rx_math_block','',0);t.block=true;t.content=s.getLines(start+1,next,0,false);s.line=next+1;return true;
});
md.renderer.rules.rx_math_block=(t,i)=>'<div class="rx-math-block">'+katex.renderToString(t[i].content,{output:'htmlAndMathml',displayMode:true,throwOnError:false,trust:false,strict:'ignore'})+'</div>';
md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml(tokens[i].content || '[图片]');
function tex(n){
  let direct=n.getAttribute('data-latex')||n.getAttribute('data-tex')||n.getAttribute('data-equation');
  let a=n.querySelector('annotation[encoding="application/x-tex"]');
  return direct||(a&&a.textContent)||'';
}
function fromHTML(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 function text(n){
  if(n.nodeType===3)return n.nodeValue.replace(/\u00a0/g,' ');
  if(n.nodeType!==1)return '';
  const tag=n.tagName.toLowerCase();
  if(['script','style','iframe','object','svg','button','input'].includes(tag))return '';
  if(n.classList.contains('katex')||tag==='math'||n.hasAttribute('data-latex')||n.hasAttribute('data-tex')||n.hasAttribute('data-equation')){
   let t=tex(n);if(t)return '$'+t+'$';
   if(tag==='math'){let visual=n.querySelector('semantics');return visual?visual.textContent:n.textContent;}
  }
  if(tag==='br')return '\n';
  if(tag==='img')return n.getAttribute('alt')||'';
  if(tag==='table'){
   let rows=Array.from(n.querySelectorAll('tr')).filter(r=>r.closest('table')===n).map(r=>Array.from(r.children).filter(c=>/^(TD|TH)$/.test(c.tagName)).map(c=>children(c).trim().replace(/\|/g,'\\|').replace(/\n+/g,' / '))).filter(r=>r.length);
   if(!rows.length)return children(n);let width=Math.max(...rows.map(r=>r.length));
   rows=rows.map(r=>{while(r.length<width)r.push('');return '| '+r.join(' | ')+' |';});
   return '\n\n'+rows[0]+'\n| '+Array(width).fill('---').join(' | ')+' |\n'+rows.slice(1).join('\n')+'\n\n';
  }
  let c=children(n);
  if(tag==='strong'||tag==='b')return c.trim()?'**'+c.trim()+'**':c;
  if(tag==='em'||tag==='i')return c.trim()?'*'+c.trim()+'*':c;
  if(tag==='del'||tag==='s'||tag==='strike')return c.trim()?'~~'+c.trim()+'~~':c;
  if(tag==='code' && n.parentElement?.tagName!=='PRE')return '`'+c.replace(/`/g,'\\`')+'`';
  if(tag==='pre')return '\n\n```\n'+n.textContent+'\n```\n\n';
  if(tag==='a'){let url=n.getAttribute('href')||'';return /^(https?:|mailto:)/i.test(url)?'['+c+']('+url.replace(/[()\s]/g,encodeURIComponent)+')':c;}
  if(/^h[1-6]$/.test(tag))return '\n\n'+'#'.repeat(+tag[1])+' '+c.trim()+'\n\n';
  if(tag==='li')return '\n- '+c.trim().replace(/\n/g,'\n  ');
  if(tag==='ul'||tag==='ol')return '\n'+c+'\n';
  if(['p','div','section','article','blockquote'].includes(tag))return '\n\n'+c.trim()+'\n\n';
  return c;
 }
 function children(n){return Array.from(n.childNodes).map(text).join('');}
 return children(doc.body).replace(/\n{3,}/g,'\n\n').trim();
}
window.RxNotes={render(text){return md.render(text)},fromHTML};
