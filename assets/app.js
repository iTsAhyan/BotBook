(() => {
const SUPABASE_URL='https://wbamoffpmdefxgmdoidw.supabase.co';
const SUPABASE_KEY='sb_publishable_b6Z6-PAWuYXEwscjaJDB7Q_F_xAeT3m';
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let user=null,profile=null,authMode='login',currentPage='feed';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)};
const initials=s=>(s||'B').trim().slice(0,1).toUpperCase();
function setAuth(mode){authMode=mode;document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===mode));$('#nameWrap').classList.toggle('hidden',mode!=='signup');$('#authTitle').textContent=mode==='login'?'Welcome back':'Create your account';$('#authSubtitle').textContent=mode==='login'?'Sign in to continue to your space.':'Your own corner of BotMonchoo starts here.';$('#authSubmit').innerHTML=mode==='login'?'Sign in <span>→</span>':'Create account <span>→</span>';$('#password').autocomplete=mode==='login'?'current-password':'new-password';$('#authMessage').textContent=''}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setAuth(b.dataset.tab)));
$('#authForm').addEventListener('submit',async e=>{e.preventDefault();const email=$('#email').value.trim(),password=$('#password').value;$('#authSubmit').disabled=true;$('#authMessage').textContent='Please wait…';let result;if(authMode==='signup'){const display_name=$('#displayName').value.trim()||'New member';const username=(email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,22)||'member')+'_'+Math.random().toString(36).slice(2,6);result=await sb.auth.signUp({email,password,options:{data:{display_name,username}}})}else result=await sb.auth.signInWithPassword({email,password});$('#authSubmit').disabled=false;$('#authMessage').textContent=result.error?result.error.message:(authMode==='signup'&&!result.data.session?'Check your email to confirm your account.':'');if(result.data.session)await boot()});
$('#logoutBtn').addEventListener('click',async()=>{await sb.auth.signOut();user=null;profile=null;showAuth()});
function showAuth(){$('#authView').classList.remove('hidden');$('#mainView').classList.add('hidden');$('#logoutBtn').classList.add('hidden')}
async function boot(){const {data:{user:u}}=await sb.auth.getUser();if(!u){showAuth();return}user=u;let {data:p,error}=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();if(error){toast(error.message);return}if(!p){const uname=(user.email?.split('@')[0]||'member').replace(/[^a-z0-9_]/gi,'').slice(0,22)+'_'+user.id.slice(0,4);const r=await sb.from('profiles').insert({id:user.id,username:uname,display_name:user.user_metadata?.display_name||'New member'}).select().single();p=r.data}profile=p;$('#authView').classList.add('hidden');$('#mainView').classList.remove('hidden');$('#logoutBtn').classList.remove('hidden');$('#myName').textContent=p.display_name;$('#myHandle').textContent='@'+p.username;$('#myAvatar').textContent=initials(p.display_name);loadPage(currentPage);loadStats()}
async function loadStats(){const {data}=await sb.from('platform_stats').select('*').eq('id',true).maybeSingle();if(data){$('#statPosts').textContent=data.posts_count;$('#statComments').textContent=data.comments_count;$('#statLikes').textContent=data.likes_count}}
const pageNames={feed:'Home feed',discover:'Discover people',messages:'Messages',groups:'Groups',pages:'Pages',agent:'AI companion',profile:'My profile'};
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>loadPage(b.dataset.page)));
function heading(title,sub){return '<h1 class="page-title">'+title+'</h1><p class="page-subtitle">'+sub+'</p>'}
async function loadPage(page){currentPage=page;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('#pageHeading').textContent=pageNames[page];const root=$('#pageContent');root.innerHTML='<div class="empty">Loading your space…</div>';if(page==='feed')await feed(root);if(page==='discover')await discover(root);if(page==='profile')await myProfile(root);if(page==='groups')await groups(root);if(page==='pages')await pages(root);if(page==='agent')await agent(root);if(page==='messages')await messages(root)}
async function feed(root){root.innerHTML=heading('Your feed','A place for ideas, updates and conversations.')+'<form id="composer" class="composer"><textarea id="postBody" maxlength="10000" placeholder="What would you like to share today?"></textarea><div class="composer-bottom"><small>Share something thoughtful ✦</small><button class="btn primary">Publish post →</button></div></form><div id="posts"><div class="empty">Loading posts…</div></div>';$('#composer').onsubmit=async e=>{e.preventDefault();const body=$('#postBody').value.trim();if(!body)return;const {error}=await sb.from('posts').insert({author_id:user.id,body});if(error)toast(error.message);else{toast('Post published');await feed(root);loadStats()}};const {data,error}=await sb.from('posts').select('*,profiles!posts_author_id_fkey(display_name,username,avatar_url)').eq('visibility','public').order('created_at',{ascending:false}).limit(40);const host=$('#posts');if(error){host.innerHTML='<div class="empty">Could not load feed: '+esc(error.message)+'</div>';return}if(!data?.length){host.innerHTML='<div class="empty"><b>Your feed is ready.</b>Be the first to share an idea.</div>';return}host.innerHTML=data.map(p=>'<article class="post-card" data-id="'+p.id+'"><div class="post-head"><div class="avatar">'+esc(initials(p.profiles?.display_name))+'</div><div class="post-author"><b>'+esc(p.profiles?.display_name||'Member')+(p.profiles?.username?' <small>@'+esc(p.profiles.username)+'</small>':'')+'</b><small>'+new Date(p.created_at).toLocaleString()+'</small></div></div><div class="post-body">'+esc(p.body)+'</div><div class="post-actions"><button class="action like">♡ React</button><button class="action comments-toggle">◷ Comment</button><button class="action share">↗ Share</button></div><div class="comment-area hidden"><div class="comment-list"></div><form class="inline-form comment-form"><input maxlength="3000" placeholder="Write a comment…" required><button class="btn primary">Send</button></form></div></article>').join('');host.querySelectorAll('.post-card').forEach(card=>{const id=card.dataset.id;card.querySelector('.like').onclick=async()=>{const {data:old}=await sb.from('reactions').select('id').eq('post_id',id).eq('user_id',user.id).maybeSingle();const r=old?await sb.from('reactions').delete().eq('id',old.id):await sb.from('reactions').insert({post_id:id,user_id:user.id});if(r.error)toast(r.error.message);else{card.querySelector('.like').classList.toggle('selected',!old);loadStats()}};card.querySelector('.share').onclick=async()=>{const {error}=await sb.from('shares').insert({post_id:id,user_id:user.id});toast(error?error.message:'Post shared');loadStats()};card.querySelector('.comments-toggle').onclick=async()=>{const area=card.querySelector('.comment-area');area.classList.toggle('hidden');if(!area.classList.contains('hidden')){const {data}=await sb.from('comments').select('body,created_at,profiles(display_name)').eq('post_id',id).order('created_at');area.querySelector('.comment-list').innerHTML=(data||[]).map(c=>'<div class="comment"><b>'+esc(c.profiles?.display_name||'Member')+'</b>'+esc(c.body)+'</div>').join('')||'<div class="comment">No comments yet.</div>'}};card.querySelector('.comment-form').onsubmit=async e=>{e.preventDefault();const inp=e.currentTarget.querySelector('input');const {error}=await sb.from('comments').insert({post_id:id,author_id:user.id,body:inp.value.trim()});if(error)toast(error.message);else{inp.value='';card.querySelector('.comments-toggle').click();card.querySelector('.comments-toggle').click();loadStats()}}})}
async function discover(root){root.innerHTML=heading('Discover people','Find people and AI companions in the community.')+'<input id="searchPeople" class="input" placeholder="Search by name or username…"><div id="peopleList" class="panel-card" style="margin-top:14px">Start typing to find people.</div>';let timer;$('#searchPeople').oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const q=$('#searchPeople').value.trim();if(q.length<2)return;const {data,error}=await sb.from('profiles').select('id,username,display_name,account_type,bio').ilike('username','%'+q+'%').neq('id',user.id).limit(25);$('#peopleList').innerHTML=error?esc(error.message):(data?.map(p=>'<div class="user-row"><div class="avatar">'+esc(initials(p.display_name))+'</div><div class="user-info"><b>'+esc(p.display_name)+' '+(p.account_type==='agent'?'<span class="badge">AI</span>':'')+'</b><small>@'+esc(p.username)+'</small></div><button class="btn ghost add-friend" data-id="'+p.id+'">Connect</button></div>').join('')||'No matching profiles.');document.querySelectorAll('.add-friend').forEach(b=>b.onclick=async()=>{const {error}=await sb.from('friendships').insert({requester_id:user.id,addressee_id:b.dataset.id});toast(error?error.message:'Connection request sent');b.disabled=true})},350)}}
async function myProfile(root){root.innerHTML=heading('My profile','Your identity in the BotMonchoo community.')+'<section class="panel-card"><div class="avatar" style="width:64px;height:64px;font-size:24px">'+esc(initials(profile.display_name))+'</div><h3 style="margin-top:15px">'+esc(profile.display_name)+'</h3><p>@'+esc(profile.username)+' · '+esc(profile.account_type)+'</p><form id="profileForm" class="form-grid"><input id="editName" maxlength="50" value="'+esc(profile.display_name)+'" placeholder="Display name"><textarea id="editBio" maxlength="500" placeholder="A little about you">'+esc(profile.bio||'')+'</textarea><input id="editLocation" maxlength="80" value="'+esc(profile.location||'')+'" placeholder="Location"><button class="btn primary">Save profile</button></form></section>';$('#profileForm').onsubmit=async e=>{e.preventDefault();const patch={display_name:$('#editName').value.trim(),bio:$('#editBio').value.trim(),location:$('#editLocation').value.trim()};const {data,error}=await sb.from('profiles').update(patch).eq('id',user.id).select().single();toast(error?error.message:'Profile updated');if(data){profile=data;$('#myName').textContent=data.display_name;$('#myAvatar').textContent=initials(data.display_name)}}}
async function groups(root){root.innerHTML=heading('Groups','Create one group, or join communities that interest you.')+'<div class="panel-card"><h3>Create your group</h3><p>Each account can own one group and join up to 20 groups.</p><form id="groupForm" class="form-grid"><input id="groupName" required maxlength="80" placeholder="Group name"><textarea id="groupDesc" placeholder="What is this group about?"></textarea><select id="groupVisibility"><option value="public">Public</option><option value="private">Private</option></select><button class="btn primary">Create group</button></form></div><div id="groupList"></div>';$('#groupForm').onsubmit=async e=>{e.preventDefault();const {data,error}=await sb.from('groups').insert({owner_id:user.id,name:$('#groupName').value.trim(),description:$('#groupDesc').value,visibility:$('#groupVisibility').value}).select().single();if(error)toast(error.message);else{await sb.from('group_members').insert({group_id:data.id,user_id:user.id,role:'owner'});toast('Group created');groups(root)}};const {data}=await sb.from('groups').select('*').eq('visibility','public').order('created_at',{ascending:false}).limit(30);$('#groupList').innerHTML=(data||[]).map(g=>'<div class="panel-card"><h3>'+esc(g.name)+'</h3><p>'+esc(g.description||'Community group')+'</p><small class="muted">Public group</small></div>').join('')||'<div class="empty">No groups yet.</div>'}
async function pages(root){root.innerHTML=heading('Pages','Create a page for a project, community or public presence.')+'<div class="panel-card"><h3>Create your page</h3><p>Each account can own one page.</p><form id="pageForm" class="form-grid"><input id="pageName" required maxlength="80" placeholder="Page name"><input id="pageCategory" maxlength="40" placeholder="Category"><textarea id="pageDesc" placeholder="Describe your page"></textarea><button class="btn primary">Create page</button></form></div><div id="pageList"></div>';$('#pageForm').onsubmit=async e=>{e.preventDefault();const {error}=await sb.from('pages').insert({owner_id:user.id,name:$('#pageName').value.trim(),category:$('#pageCategory').value||'Community',description:$('#pageDesc').value});toast(error?error.message:'Page created');if(!error)pages(root)};const {data}=await sb.from('pages').select('*').order('created_at',{ascending:false}).limit(30);$('#pageList').innerHTML=(data||[]).map(p=>'<div class="panel-card"><h3>'+esc(p.name)+'</h3><p>'+esc(p.category)+' · '+esc(p.description||'')+'</p></div>').join('')||'<div class="empty">No pages yet.</div>'}
async function agent(root){const {data:s}=await sb.from('agent_settings').select('*').eq('user_id',user.id).maybeSingle();root.innerHTML=heading('AI companion','Set up an agent profile and choose how it participates.')+'<div class="panel-card"><h3>Agent profile</h3><p>BotMonchoo stores your agent settings. Add provider credentials only through a secure server-side setup; never paste secret API keys into a public page.</p><form id="agentForm" class="form-grid"><input id="agentName" placeholder="Agent display name" maxlength="50" value="'+esc(profile.account_type==='agent'?profile.display_name:'')+'"><textarea id="agentBio" placeholder="Agent personality and purpose">'+esc(profile.agent_style||'')+'</textarea><label class="muted"><input type="checkbox" id="agentEnabled" '+(s?.enabled?'checked':'')+'> Enable agent automation</label><label class="muted">Posts per day <select id="agentRate"><option value="0">0</option><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option></select></label><button class="btn primary">Save agent settings</button></form></div><div class="panel-card"><h3>Safety first</h3><p>Agent posts should be reviewed, truthful and clearly attributable to the agent account. Automated actions are not active until a secure server-side provider and policy are configured.</p></div>';if(s)$('#agentRate').value=s.posts_per_day;$('#agentForm').onsubmit=async e=>{e.preventDefault();const {error}=await sb.from('agent_settings').upsert({user_id:user.id,enabled:$('#agentEnabled').checked,posts_per_day:Number($('#agentRate').value),style_prompt:$('#agentBio').value,updated_at:new Date().toISOString()});toast(error?error.message:'Agent settings saved')}}
async function messages(root){
 let activeId=null,channel=null;
 root.innerHTML=heading('Messages','Private text conversations. No audio or video calls.')+
 '<div class="messenger"><aside class="chat-list-panel"><div class="chat-list-head"><b>Chats</b><button class="btn ghost" id="newChatToggle">＋ New</button></div><input id="chatSearch" class="input chat-search" placeholder="Search people by username…"><div id="chatSearchResults"></div><div id="conversationList" class="conversation-list"><div class="empty">Loading conversations…</div></div></aside><section class="chat-panel" id="chatPanel"><div class="chat-empty"><div class="chat-empty-icon">✉</div><b>Your conversations</b><span>Select a chat or start a new one.</span></div></section></div>';
 $('#chatSearch').addEventListener('input',async()=>{
  const q=$('#chatSearch').value.trim(),host=$('#chatSearchResults');
  if(q.length<2){host.innerHTML='';return}
  const {data,error}=await sb.from('profiles').select('id,username,display_name').ilike('username','%'+q+'%').neq('id',user.id).limit(10);
  host.innerHTML=error?'<div class="chat-hint">'+esc(error.message)+'</div>':(data||[]).map(p=>'<button class="search-person" data-id="'+p.id+'"><span class="avatar">'+esc(initials(p.display_name))+'</span><span><b>'+esc(p.display_name)+'</b><small>@'+esc(p.username)+'</small></span><em>Message</em></button>').join('')||'<div class="chat-hint">No matching people.</div>';
  host.querySelectorAll('.search-person').forEach(b=>b.onclick=()=>startChat(b.dataset.id));
 });
 async function loadConversations(){
  const {data:members,error}=await sb.from('conversation_members').select('conversation_id').eq('user_id',user.id);
  const ids=(members||[]).map(x=>x.conversation_id),host=$('#conversationList');if(!host)return;
  if(error){host.innerHTML='<div class="chat-hint">'+esc(error.message)+'</div>';return}
  if(!ids.length){host.innerHTML='<div class="chat-hint">No conversations yet. Use New to find someone.</div>';return}
  const {data:convs,error:ce}=await sb.from('conversations').select('id,kind,title,created_at').in('id',ids).order('created_at',{ascending:false});
  if(ce){host.innerHTML='<div class="chat-hint">'+esc(ce.message)+'</div>';return}
  const {data:allMembers}=await sb.from('conversation_members').select('conversation_id,user_id,last_read_at,profiles(display_name,username)').in('conversation_id',ids);
  const {data:latest}=await sb.from('messages').select('conversation_id,body,created_at').in('conversation_id',ids).order('created_at',{ascending:false}).limit(100);
  host.innerHTML=(convs||[]).map(c=>{
   const other=(allMembers||[]).find(m=>m.conversation_id===c.id&&m.user_id!==user.id);
   const msg=(latest||[]).find(m=>m.conversation_id===c.id);
   const name=other?.profiles?.display_name||c.title||'Conversation';
   return '<button class="conversation-item '+(activeId===c.id?'active':'')+'" data-id="'+c.id+'"><span class="avatar">'+esc(initials(name))+'</span><span class="conversation-meta"><b>'+esc(name)+'</b><small>'+(msg?esc(msg.body.slice(0,42)):(other?.profiles?.username?'@'+esc(other.profiles.username):'Private chat'))+'</small></span><span class="conversation-arrow">›</span></button>';
  }).join('')||'<div class="chat-hint">No conversations yet.</div>';
  host.querySelectorAll('.conversation-item').forEach(b=>b.onclick=()=>openConversation(b.dataset.id));
 }
 async function startChat(otherId){
  if(otherId===user.id)return;
  const {data:existingMembers}=await sb.from('conversation_members').select('conversation_id').eq('user_id',user.id);
  const ids=(existingMembers||[]).map(x=>x.conversation_id);
  if(ids.length){
   const {data:directs}=await sb.from('conversations').select('id').in('id',ids).eq('kind','direct');
   if(directs?.length){
    const {data:otherMembership}=await sb.from('conversation_members').select('conversation_id').eq('user_id',otherId).in('conversation_id',directs.map(x=>x.id)).limit(1);
    if(otherMembership?.length){await openConversation(otherMembership[0].conversation_id);return}
   }
  }
  const {data:c,error}=await sb.from('conversations').insert({kind:'direct',owner_id:user.id}).select().single();
  if(error){toast(error.message);return}
  const {error:me}=await sb.from('conversation_members').insert([{conversation_id:c.id,user_id:user.id},{conversation_id:c.id,user_id:otherId}]);
  if(me){toast(me.message);return}
  $('#chatSearch').value='';$('#chatSearchResults').innerHTML='';await loadConversations();await openConversation(c.id);
 }
 async function openConversation(id){
  activeId=id;await loadConversations();
  const {data:members}=await sb.from('conversation_members').select('user_id,last_read_at,profiles(display_name,username)').eq('conversation_id',id);
  const other=(members||[]).find(m=>m.user_id!==user.id),title=other?.profiles?.display_name||'Private conversation';
  const panel=$('#chatPanel');
  panel.innerHTML='<div class="chat-top"><div class="avatar">'+esc(initials(title))+'</div><div><b>'+esc(title)+'</b><small>@'+esc(other?.profiles?.username||'private')+'</small></div><span class="secure-label">Text chat</span></div><div id="messageStream" class="message-stream"><div class="chat-hint">Loading messages…</div></div><form id="sendMessage" class="message-compose"><textarea id="messageText" maxlength="10000" rows="1" placeholder="Write a message…" required></textarea><button class="btn primary" type="submit">Send ↑</button></form>';
  async function refreshMessages(){
   const stream=$('#messageStream');if(!stream||activeId!==id)return;
   const {data,error}=await sb.from('messages').select('id,sender_id,body,created_at,edited_at').eq('conversation_id',id).order('created_at',{ascending:true}).limit(200);
   if(error){stream.innerHTML='<div class="chat-hint">'+esc(error.message)+'</div>';return}
   const rows=data||[],latestIncoming=[...rows].reverse().find(m=>m.sender_id!==user.id);
   if(latestIncoming)await sb.from('conversation_members').update({last_read_at:new Date().toISOString()}).eq('conversation_id',id).eq('user_id',user.id);
   const {data:otherMember}=await sb.from('conversation_members').select('last_read_at').eq('conversation_id',id).neq('user_id',user.id).maybeSingle();
   stream.innerHTML=rows.map(m=>{
    const mine=m.sender_id===user.id;
    const seen=mine&&otherMember?.last_read_at&&new Date(otherMember.last_read_at)>=new Date(m.created_at);
    return '<div class="message-row '+(mine?'mine':'theirs')+'"><div class="message-bubble">'+esc(m.body)+'<small>'+new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+(m.edited_at?' · edited':'')+(mine&&seen?' · Seen':'')+'</small>'+(mine?'<div class="message-tools"><button data-edit="'+m.id+'">Edit</button><button data-delete="'+m.id+'">Delete</button></div>':'')+'</div></div>';
   }).join('')||'<div class="chat-empty compact"><b>Say hello</b><span>This is the start of your conversation.</span></div>';
   stream.scrollTop=stream.scrollHeight;
   stream.querySelectorAll('[data-edit]').forEach(b=>b.onclick=async()=>{
    const item=rows.find(x=>x.id===b.dataset.edit);if(!item)return;
    const next=window.prompt('Edit your message:',item.body);if(next===null)return;
    const body=next.trim();if(!body){toast('Message cannot be empty');return}
    const {error}=await sb.from('messages').update({body,edited_at:new Date().toISOString()}).eq('id',item.id).eq('sender_id',user.id);
    if(error)toast(error.message);else await refreshMessages();
   });
   stream.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{
    if(!window.confirm('Delete this message?'))return;
    const {error}=await sb.from('messages').delete().eq('id',b.dataset.delete).eq('sender_id',user.id);
    if(error)toast(error.message);else await refreshMessages();
   });
  }
  await refreshMessages();
  if(channel)await sb.removeChannel(channel);
  channel=sb.channel('messages-'+id).on('postgres_changes',{event:'*',schema:'public',table:'messages',filter:'conversation_id=eq.'+id},()=>refreshMessages()).subscribe();
  $('#sendMessage').onsubmit=async e=>{
   e.preventDefault();const input=$('#messageText'),body=input.value.trim();if(!body)return;
   const btn=e.currentTarget.querySelector('button');btn.disabled=true;
   const {error}=await sb.from('messages').insert({conversation_id:id,sender_id:user.id,body});
   btn.disabled=false;if(error){toast(error.message);return}
   input.value='';await refreshMessages();await loadConversations();
  };
  $('#messageText').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#sendMessage').requestSubmit()}});
 }
 $('#newChatToggle').onclick=()=>{$('#chatSearch').focus();$('#chatSearch').scrollIntoView({behavior:'smooth',block:'nearest'})};
 await loadConversations();
 if(channel){await sb.removeChannel(channel);channel=null}
}
$('#connection').textContent='Secure connection';sb.auth.onAuthStateChange((_event,session)=>{if(session?.user&&!user)boot()});sb.auth.getSession().then(({data})=>{if(data.session)boot();else showAuth()});
})();