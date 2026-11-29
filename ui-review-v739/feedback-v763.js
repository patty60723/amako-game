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
    '電話除了找同學，也藏了一些小東西。',
    '117 可以聽時間；177 是遊戲裡的小彩蛋，會帶來現實的東京天氣預報。',
    '在遊戲裡輸入號碼就能試試，不會真的撥出電話。'
  ];
  window.AmakoFeedback={post,person,authorComments,configured:!!endpoint,list:before=>request('GET',null,before),publish:body=>request('POST',body)};
})();
