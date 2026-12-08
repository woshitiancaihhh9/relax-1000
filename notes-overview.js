(function(){
  'use strict';
  var list=document.getElementById('notes-list'),loading=document.getElementById('notes-loading'),warning=document.getElementById('notes-warning');
  var notes={};try{notes=JSON.parse(localStorage.getItem('relax1000.notes')||'{}')||{};}catch(e){}
  var ids=Object.keys(notes).filter(function(id){return typeof notes[id]==='string'&&notes[id].trim();}).sort(function(a,b){return a.localeCompare(b,'en',{numeric:true});});
  var chapters={};document.querySelectorAll('.toc-ch[data-ch]').forEach(function(a){
    var prev=a.previousElementSibling;while(prev&&!prev.classList.contains('toc-part'))prev=prev.previousElementSibling;
    chapters[a.dataset.ch]={url:a.getAttribute('href'),label:(prev?prev.textContent+' · ':'')+a.querySelector('.toc-title').textContent};
  });
  function loadPage(url){return fetch(url).then(function(r){if(!r.ok)throw Error('page '+r.status);return r.text();}).then(function(t){return new DOMParser().parseFromString(t,'text/html');});}
  var found={},failed=false;
  function collect(doc,url){doc.querySelectorAll('article.q').forEach(function(a){var input=a.querySelector('input.master-cb'),id=input&&input.dataset.qid;if(id&&ids.indexOf(id)!==-1&&!found[id])found[id]={node:a,url:url,anchor:a.id};});}
  var chapterIds=Array.from(new Set(ids.map(function(id){var m=id.match(/^(p\d+c\d+)q\d+$/);return m&&m[1];}).filter(function(ch){return ch&&chapters[ch];})));
  Promise.all(chapterIds.map(function(ch){var url=chapters[ch].url;
    return loadPage(url).then(function(doc){collect(doc,url);var links=Array.from(doc.querySelectorAll('.chunks a')).map(function(a){return a.getAttribute('href');}).filter(function(href){return new RegExp('^'+ch+'-\\d+\\.html$').test(href);});
      return Promise.all(links.map(function(link){return loadPage(link).then(function(d){collect(d,link);}).catch(function(){failed=true;});}));
    }).catch(function(){failed=true;});
  })).then(function(){
    ids.forEach(function(id){var m=id.match(/^(p\d+c\d+)q(\d+)$/),ch=m&&chapters[m[1]],rec=found[id],article;
      if(rec){article=rec.node;article.id='notes-'+id;var link=document.createElement('a');link.className='rx-note-origin';link.href=rec.url+'#'+rec.anchor;link.textContent=(ch?ch.label:'原题')+' · 返回原题 ↗';article.insertBefore(link,article.firstChild);}
      else{failed=true;article=document.createElement('article');article.className='q';article.id=id;var h=document.createElement('div');h.className='q-head';var num=document.createElement('span');num.className='q-num';num.textContent=(ch?ch.label+' · ':'')+(m?'第 '+m[2]+' 题':id);h.appendChild(num);article.appendChild(h);var msg=document.createElement('p');msg.textContent='原题暂时无法加载，笔记仍保留；请检查网络后刷新。';article.appendChild(msg);}
      list.appendChild(article);
    });
    loading.textContent=ids.length?'共 '+ids.length+' 道题有笔记。':'还没有笔记。到任意题目下的“我的笔记”写下内容，就会在这里集中显示。';
    if(failed){warning.hidden=false;warning.textContent='部分原题暂时无法加载，笔记仍在下方显示。请检查网络后刷新。';}
    var app=document.createElement('script');app.src='app.js?v=allnotes-20261101';document.body.appendChild(app);
    window.addEventListener('storage',function(e){if(e.key!=='relax1000.notes')return;var next={};try{next=JSON.parse(e.newValue||'{}')||{};}catch(err){}if(Object.keys(next).some(function(k){return typeof next[k]==='string'&&next[k].trim()&&ids.indexOf(k)<0;})){warning.hidden=false;warning.textContent='其他页面新增了笔记，刷新后即可显示。';}});
  });
})();
