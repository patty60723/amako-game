/* Real player feedback is a separate remote resource, never a story/save owner. */
(() => {
  const endpoint = Object.prototype.hasOwnProperty.call(window,'AmakoFeedbackEndpoint') ? window.AmakoFeedbackEndpoint : 'https://amako-player-feedback.vercel.app/api/comments';
  const post = {id:'amako-player-feedback',author_id:'amako_creator',time_label:'創作者貼文',kind:'player_feedback',text:'我做了一個叫做「雨子」的遊戲，邀請大家來玩！可以留言給我感想或是回饋唷！',like_count:0,comments:[]};
  const person = {name:'雨子製作室',avatar:'media/avatars/amako-creator.svg',bio:'《雨子》的遊戲製作與玩家回饋。',story_contact:false};
  async function request(method, body, before) {
    if (!endpoint) throw new Error('留言服務尚未開放。');
    const url=new URL(endpoint);if(before)url.searchParams.set('before',before);
    const response=await fetch(url,{method,credentials:'omit',headers:method==='POST'?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
    const result=await response.json();if(!response.ok)throw new Error(result.message||'留言暫時無法載入，請稍後再試。');return result;
  }
  const authorComments=[
    '開發小記｜發布前整理通訊錄，才發現不小心把日本的特殊號碼也放進去了。幸好最後檢查時有找到，已經從通訊錄裡刪掉了。這下應該沒問題了吧……',
    '開發小記｜筆友 App 的名字，最後定為「來自遠方」。喜歡這四個字，好像還沒拆開信，就已經有一段路途在裡面。',
    '開發小記｜替 Connect 留下了深色和一點暖黃，讓它跟「來自遠方」有不同的樣子。同一張書桌前，也可以通往不一樣的地方。',
    '開發小記｜寫回信時，文字會慢慢出現。希望那一小段等待，像是在想：接下來，該怎麼把話說下去。'
  ];
  const communityComments=[
    {id:'dev-diary-miho',author_id:'member_matsuura_miho',time_label:'社團成員',text:'通訊錄這個詞好久沒看到了。以前家裡電話旁邊總放一本。'},
    {id:'dev-diary-ryo',author_id:'member_ogura_ryo',time_label:'社團成員',text:'下班再來看看，先留個記號 📌'},
    {id:'dev-diary-mariko',author_id:'member_uno_mariko',time_label:'社團成員',text:'「來自遠方」這個名字很好聽。突然想起以前等信的感覺 (´▽｀)'}
  ];
  const hintThread=[
    {id:'special-number-question',author_id:'member_ogura_ryo',reply_to:'dev-diary-pinned-0',time_label:'社團成員',text:'什麼特殊電話啊？難道是報警電話嗎wwww'},
    {id:'special-number-answer',author_id:post.author_id,reply_to:'special-number-question',time_label:'作者',text:'嗯哼~還有像是天氣預報跟報時台之類的 😉'}
  ];
  window.AmakoFeedback={post,person,authorComments,communityComments,hintThread,configured:!!endpoint,list:before=>request('GET',null,before),publish:body=>request('POST',body)};
})();
