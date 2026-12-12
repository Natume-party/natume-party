// Natume guestbook: visitor content is always inserted as text, never HTML.
let adminKey = '';
let visitorForm;
const make = (tag, cls='', value='') => {
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  e.textContent=value;
  return e;
};
async function api(path='',options={}) {
  const r=await fetch('/api/guestbook'+path,{cache:'no-store',...options});
  const body=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(body.error||'请求失败');
  return body;
}
const jsonHeaders={'Content-Type':'application/json'};
const ENVELOPE='<svg class="gb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="1.6"/><path d="M3.6 7.2 12 12.9l8.4-5.7"/></svg>';
const fmtDate=(ts)=>{const d=new Date(ts*1000);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
function feedback(node, message, success = false) {
  node.textContent = message;
  node.classList.toggle('ok', success);
}

function attachForm(slot) {
  if (visitorForm) {
    slot.replaceWith(visitorForm);
    return;
  }
  visitorForm = slot;
  const author = slot.querySelector('#gb-name'),
    message = slot.querySelector('#gb-msg');
  const status = slot.querySelector('#gb-status'),
    button = slot.querySelector('button[type=submit]');
  slot.addEventListener('input', () => feedback(status, ''));
  slot.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    author.readOnly = message.readOnly = true;
    feedback(status, '正在投递…');
    try {
      const body = JSON.stringify({ author: author.value.trim(), message: message.value.trim() });
      const result = await api('', { method: 'POST', headers: jsonHeaders, body });
      slot.reset();
      feedback(status, result.notice, true);
    } catch (err) {
      feedback(status, err.message);
    } finally {
      author.readOnly = message.readOnly = button.disabled = false;
    }
  });
}

export async function renderGuestbook(host) {
  host.innerHTML=[
    '<section class="guestbook"><header class="gb-head"><h2>'+ENVELOPE+'河边留言簿</h2>',
    '<p class="gb-intro">你在院子里发现了什么？也欢迎写下想和我聊的事。</p></header>',
    '<div class="gb-body">',
    '<form id="gb-form" class="gb-form"><label for="gb-name">怎么称呼你？</label>',
    '<input id="gb-name" maxlength="32" required placeholder="你的昵称" autocomplete="nickname">',
    '<label for="gb-msg">想说些什么？</label>',
    '<textarea id="gb-msg" maxlength="500" rows="3" required placeholder="给 Natume 留一句话…"></textarea>',
    '<small>留言审核后公开。切换栏目会保留草稿，刷新网页后清空。请勿填写私人资料。</small>',
    '<button type="submit">投进信箱 ↗</button><p id="gb-status" role="status"></p></form>',
    '<section class="gb-letters"><div class="gb-head-row"><h3>河边的来信</h3>',
    '<button type="button" id="gb-refresh">刷新</button></div>',
    '<div id="gb-list" aria-live="polite">正在读信…</div></section>',
    '</div>',
    '<details class="gb-owner"><summary>Natume 管理留言</summary>',
    '<form id="gb-login"><label for="gb-key">管理员密钥（不保存到浏览器）</label>',
    '<input id="gb-key" type="password" required autocomplete="off" placeholder="输入管理员密钥">',
    '<button type="submit">进入管理</button></form><p id="gb-owner-status" role="status"></p>',
    '<div id="gb-owner-list"></div><button type="button" id="gb-logout" hidden>退出管理</button>',
    '</details></section>'
  ].join('');
  const section=host.querySelector('.guestbook');
  const $=q=>section.querySelector(q),list=$('#gb-list'),adminList=$('#gb-owner-list');
  attachForm($('#gb-form'));
  async function refresh() {
    try {
      const {messages}=await api();
      list.replaceChildren();
      if(!messages.length){list.append(make('p','gb-empty','还没有公开留言。你可以留下第一封信。'));return;}
      for(const x of messages){
        const box=make('article','gb-entry'),head=make('div','gb-entry-head');
        head.append(make('strong','',x.author),make('time','',fmtDate(x.createdAt)));
        box.append(head,make('p','gb-text',x.message));
        if(x.reply) {
          const reply=make('div','gb-reply');
          reply.append(make('strong','','Natume 回复'),make('p','',x.reply));
          box.append(reply);
        }
        list.append(box);
      }
    }catch(e){feedback(list,e.message);}
  }
  $('#gb-refresh').addEventListener('click',refresh);
  async function manage() {
    const data=await api('/admin',{headers:{Authorization:'Bearer '+adminKey}});
    $('#gb-login').hidden=true;$('#gb-logout').hidden=false;
    adminList.replaceChildren();
    if(!data.messages.length)adminList.append(make('p','','没有需要处理的留言。'));
    for(const x of data.messages) {
      const box=make('article','gb-admin-entry');
      box.append(make('strong','',x.author+(x.status==='pending'?' · 待审核':' · 已公开')),make('p','gb-text',x.message));
      const textarea=make('textarea');textarea.rows=2;textarea.maxLength=500;
      textarea.value=x.reply||'';textarea.placeholder='Natume 回复';
      const actions=make('div','gb-admin-actions');
      for(const [action,label] of [['reply','回复并公开'],['approve','只公开'],['hide','隐藏']]){
        const b=make('button','',label);b.type='button';
        b.addEventListener('click',async()=>{
          b.disabled=true;
          try{
            await api('/admin/'+x.id,{method:'POST',headers:{...jsonHeaders,Authorization:'Bearer '+adminKey},body:JSON.stringify({action,reply:textarea.value})});
            feedback($('#gb-owner-status'),'已保存',true);
            await manage();await refresh();
          }catch(e){feedback($('#gb-owner-status'),e.message);}
          finally{b.disabled=false;}
        });
        actions.append(b);
      }
      box.append(textarea,actions);adminList.append(box);
    }
  }
  $('#gb-login').addEventListener('submit',async e=>{
    e.preventDefault();adminKey=$('#gb-key').value.trim();$('#gb-key').value='';
    try{await manage();feedback($('#gb-owner-status'),'管理员身份已验证',true);}
    catch(err){adminKey='';feedback($('#gb-owner-status'),err.message);}
  });
  $('#gb-logout').addEventListener('click',()=>{
    adminKey='';$('#gb-login').hidden=false;$('#gb-logout').hidden=true;
    adminList.replaceChildren();feedback($('#gb-owner-status'),'已退出');
  });
  // 展开管理区后把登录框带进视野：卡片本身是滚动容器，否则点了像没反应
  const owner=$('.gb-owner');
  owner.addEventListener('toggle',()=>{
    if(!owner.open)return;
    requestAnimationFrame(()=>{
      const target=$('#gb-login').hidden?adminList:$('#gb-key');
      target?.scrollIntoView({block:'center',behavior:'smooth'});
    });
  });
  await refresh();
}
