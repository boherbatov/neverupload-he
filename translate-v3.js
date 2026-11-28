/* NeverUpload HE - client-side UI translation, applied after hydration */
(function(){
  var DICT_URL='/neverupload-he/dict.json';
  var dict=null, pairs=null;
  var SKIP={SCRIPT:1,STYLE:1,CODE:1,PRE:1,IFRAME:1,NOSCRIPT:1};
  function translateString(s){
    if(!s||s.length<2) return s;
    for(var i=0;i<pairs.length;i++){
      var en=pairs[i][0];
      if(s.indexOf(en)!==-1) s=s.split(en).join(pairs[i][1]);
    }
    return s;
  }
  function doNode(n){
    var v=n.nodeValue;
    var t=translateString(v);
    if(t!==v) n.nodeValue=t;
  }
  function walk(root){
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
      var p=n.parentNode;
      if(!p||SKIP[p.tagName]) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }});
    var nodes=[],n;
    while((n=w.nextNode())) nodes.push(n);
    for(var i=0;i<nodes.length;i++) doNode(nodes[i]);
  }
  function attrs(root){
    var els=root.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
    for(var i=0;i<els.length;i++){
      var el=els[i];
      ['placeholder','title','aria-label','alt'].forEach(function(a){
        var v=el.getAttribute(a);
        if(v){var t=translateString(v); if(t!==v) el.setAttribute(a,t);}
      });
    }
  }
  function run(root){ walk(root); attrs(root); }
  var timer=null;
  function schedule(){ if(timer) return; timer=setTimeout(function(){ timer=null; run(document.body); },150); }
  function start(){
    run(document.body);
    var mo=new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var m=muts[i];
        if(m.type==='characterData'){ doNode(m.target); }
        else if(m.addedNodes){
          for(var j=0;j<m.addedNodes.length;j++){
            var nd=m.addedNodes[j];
            if(nd.nodeType===3) doNode(nd);
            else if(nd.nodeType===1 && !SKIP[nd.tagName]){ walk(nd); attrs(nd); }
          }
        }
      }
    });
    mo.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  fetch(DICT_URL).then(function(r){return r.json()}).then(function(d){
    dict=d;
    pairs=Object.keys(d).map(function(k){return [k,d[k]]})
      .filter(function(p){return p[0].length>=2})
      .sort(function(a,b){return b[0].length-a[0].length});
    function kickoff(){
      start();
      // React may re-render some nodes after hydration; re-translate on a few delayed passes
      [400,1000,2000,4000,8000,15000].forEach(function(ms){ setTimeout(function(){ run(document.body); },ms); });
    }
    if(document.readyState==='complete') kickoff();
    else window.addEventListener('load',kickoff);
  });
})();
