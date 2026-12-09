(() => {
  const SUPABASE_URL = 'https://prymfqmgptdmzbqwxhov.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_UX4shpvjQ2sJ9XdQZ-uNzQ_xkiCRO7C';
  const REGISTER_URL = SUPABASE_URL + '/functions/v1/username-register';
  const LOGIN_DOMAIN = 'login.vayrona.invalid';
  const ADMIN_ID = 'bd475096-b6ee-43e0-ba4e-cf8167f2ccee';
  const BUCKET = 'vayrona-music';
  const PROPOSALS_BUCKET = 'track-proposals';
  const AVATAR_BUCKET = 'vayrona-avatars';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storage:window.localStorage,storageKey:'sb-prymfqmgptdmzbqwxhov-auth-token'}});
  const $ = id => document.getElementById(id);
  let isRegister = true, toastTimer, currentUser = null, tracks = [], currentTrackId = null, favorites = new Set(), waveMode = false, waveQueue = [], playlistQueueMode = false, playlistQueue = [], chatCooldownUntil = 0, chatCooldownTimer = null, userBadges = new Map(), listenSession = null, userPlaylist = null, playlistTracks = [], listeningHistory = [], userAvatars = new Map(), premieres = [], notifications = [], notificationsChannel = null;
  const audio = $('audioPlayer');

  function readLocalCache(key){try{const raw=localStorage.getItem('vayrona:'+key);return raw?JSON.parse(raw):null}catch(error){console.warn('Local cache read failed:',error);return null}}
  function writeLocalCache(key,value){try{localStorage.setItem('vayrona:'+key,JSON.stringify(value))}catch(error){console.warn('Local cache write failed:',error)}}
  function toast(message){const node=$('toast');node.textContent=message;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2800)}
  function showMessage(message,success=false){$('authMessage').textContent=message;$('authMessage').classList.toggle('success',success)}
  function setLoading(loading){$('authSubmit').disabled=loading;$('authSubmit').innerHTML=loading?'Подожди...':(isRegister?'Создать аккаунт <span>↗</span>':'Войти <span>↗</span>')}
  function setAuthMode(register){isRegister=register;$('authTitle').innerHTML=register?'Твоя музыка<br><span>начинается здесь.</span>':'С возвращением<br><span>в VAYRONA.</span>';$('authDescription').textContent=register?'Создай аккаунт VAYRONA за пару секунд.':'Войди, чтобы продолжить свою музыкальную историю.';$('authSubmit').innerHTML=register?'Создать аккаунт <span>↗</span>':'Войти <span>↗</span>';$('switchText').textContent=register?'Уже есть аккаунт?':'Впервые здесь?';$('switchMode').textContent=register?'Войти':'Создать аккаунт';$('password').autocomplete=register?'new-password':'current-password';showMessage('')}
  const validUsername=value=>/^[A-Za-z0-9_]{3,24}$/.test(value);
  const internalEmail=username=>username.toLowerCase()+'@'+LOGIN_DOMAIN;
  async function register(username,password){const response=await fetch(REGISTER_URL,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_KEY},body:JSON.stringify({username,password})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||data.message||'Не удалось создать аккаунт. Попробуй ещё раз.')}
  async function submitAuth(event){event.preventDefault();const username=$('username').value.trim(),password=$('password').value;if(!validUsername(username))return showMessage('Имя: 3–24 символа, только A–Z, 0–9 и _.');if(password.length<8||password.length>128)return showMessage('Пароль должен содержать от 8 до 128 символов.');setLoading(true);showMessage('');try{if(isRegister)await register(username,password);const {error}=await client.auth.signInWithPassword({email:internalEmail(username),password});if(error)throw error;await enterApp(username)}catch(error){const msg=error?.message||'Что-то пошло не так.';showMessage(msg.toLowerCase().includes('already')||msg.toLowerCase().includes('duplicate')?'Это имя уже занято. Придумай другое.':msg)}finally{setLoading(false)}}
  function addArtistBadge(container,artist){
    container.replaceChildren(document.createTextNode(artist||'VAYRONA'));
    if(String(artist||'').trim().toLowerCase()!=='vayrona')return;
    const badge=document.createElement('span');badge.className='vayrona-verified blue';badge.setAttribute('role','img');badge.setAttribute('aria-label','Подтверждённый автор VAYRONA');badge.title='Подтверждённый автор VAYRONA';
    badge.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="badge-rosette" d="M12 1.5 14.2 3l2.7-.3 1.2 2.4 2.5 1.1-.3 2.8 1.5 2.2-1.5 2.2.3 2.7-2.5 1.2-1.2 2.4-2.7-.3-2.2 1.5-2.2-1.5-2.7.3-1.2-2.4-2.5-1.2.3-2.7L2.2 12l1.5-2.2-.3-2.8 2.5-1.1 1.2-2.4 2.7.3z"/><path class="badge-check" d="m7.8 12.2 2.7 2.7 5.8-6"/></svg>';
    container.append(badge);
  }
  function fillUserMarks(container,username){container.replaceChildren();const record=userBadges.get(String(username||'').trim().toLowerCase());if(!record)return;if(record.badge_color){const badge=document.createElement('span');badge.className='vayrona-verified '+record.badge_color;badge.setAttribute('role','img');badge.setAttribute('aria-label','Подтверждённый аккаунт');badge.title=({blue:'Подтверждённый аккаунт',gold:'Золотая отметка',red:'Красная отметка'})[record.badge_color]||'Подтверждено';badge.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="badge-rosette" d="M12 1.5 14.2 3l2.7-.3 1.2 2.4 2.5 1.1-.3 2.8 1.5 2.2-1.5 2.2.3 2.7-2.5 1.2-1.2 2.4-2.7-.3-2.2 1.5-2.2-1.5-2.7.3-1.2-2.4-2.5-1.2.3-2.7L2.2 12l1.5-2.2-.3-2.8 2.5-1.1 1.2-2.4 2.7.3z"/><path class="badge-check" d="m7.8 12.2 2.7 2.7 5.8-6"/></svg>';container.append(badge)}if(record.fake_mark){const fake=document.createElement('span');fake.className='vayrona-fake';fake.textContent='FAKE';fake.title='Метка FAKE';container.append(fake)}}
  function refreshOwnMarks(){fillUserMarks($('sideMarks'),$('sideUsername').textContent);fillUserMarks($('topMarks'),$('topUsername').textContent);fillUserMarks($('profileMarks'),$('profileUsername').textContent)}
  async function loadUserBadges(){const {data,error}=await client.from('user_badges').select('username,username_normalized,badge_color,fake_mark');if(error){console.error('Badge list error:',error);return}userBadges=new Map((data||[]).map(row=>[row.username_normalized,row]));refreshOwnMarks()}
  function setUsername(name){const username=name||'Пользователь';$('sideUsername').textContent=username;$('topUsername').textContent=username;$('profileUsername').textContent=username;['sideAvatar','topAvatar','profileAvatar'].forEach(id=>$(id).textContent=username.slice(0,1).toUpperCase());refreshOwnMarks();refreshVisibleAvatars()}
  async function enterApp(fallbackName,sessionUser){
    if(sessionUser)currentUser=sessionUser;
    else{const result=await client.auth.getUser();currentUser=result.data?.user||null;}
    let profileName=currentUser?.user_metadata?.username||fallbackName||'';
    const isAdmin=currentUser?.id===ADMIN_ID;
    setUsername(profileName||'Пользователь');
    $('publisherPanel').classList.toggle('hidden',!isAdmin);
    $('signOut').classList.toggle('hidden',!isAdmin);
    if(isAdmin)loadOwnerProfileStats();
    $('authView').classList.add('hidden');
    $('sessionRestore')?.classList.add('hidden');
    $('appView').classList.remove('hidden');
    showPage('home');
    if(currentUser?.id){
      client.from('user_profiles').select('username,username_normalized').eq('id',currentUser.id).maybeSingle()
        .then(({data})=>{if(data?.username)setUsername(data.username)})
        .catch(error=>console.warn('Profile refresh:',error));
    }
    await Promise.all([loadUserBadges(),loadUserAvatars()]);
    subscribeToNotifications();
    await Promise.all([loadTracks(),loadFavorites(),loadChat(),loadLeaderboard(),loadAnnouncements(),loadPremieres(),loadNotifications(),loadOwnRestriction(),loadPlaylist(),loadListeningHistory(),loadMySupportRequests(),loadAdminSupportRequests()]);
  }
  function showPage(page){['home','search','chat','collection','playlist','profile','support','leaderboard','suggest','suggestions','notifications'].forEach(name=>$(name+'Page').classList.toggle('hidden',name!==page));document.querySelectorAll('.nav-link[data-tab],.mobile-link[data-tab]').forEach(button=>button.classList.toggle('active',button.dataset.tab===page));const labels={home:'ГЛАВНАЯ',search:'ПОИСК',chat:'ОБЩИЙ ЧАТ',collection:'МОЯ КОЛЛЕКЦИЯ',playlist:'МОЙ ПЛЕЙЛИСТ',profile:'ПРОФИЛЬ',support:'ПОДДЕРЖКА',leaderboard:'ЛИДЕРБОРД',suggest:'ПРЕДЛОЖИТЬ ТРЕК',suggestions:'ПРЕДЛОЖЕНИЯ',notifications:'УВЕДОМЛЕНИЯ'};$('crumbPage').textContent=labels[page]||'VAYRONA';$('appView').classList.toggle('on-home',page==='home');window.scrollTo({top:0,behavior:'smooth'})}
  async function signOut(){audio.pause();audio.removeAttribute('src');$('playerBar').classList.remove('is-visible');$('fullPlayer').classList.remove('is-open','has-track');await client.auth.signOut();currentUser=null;favorites.clear();userPlaylist=null;playlistTracks=[];listeningHistory=[];waveQueue=[];waveMode=false;playlistQueue=[];playlistQueueMode=false;$('waveButton').classList.remove('active');$('waveButton').setAttribute('aria-pressed','false');$('waveCaption').textContent='Случайные песни из каталога';if(notificationsChannel){client.removeChannel(notificationsChannel);notificationsChannel=null}$('appView').classList.add('hidden');$('authView').classList.remove('hidden');$('password').value='';showMessage('Ты вышел из аккаунта.',true)}
  function formatTime(seconds){if(!Number.isFinite(seconds))return '--:--';return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')}
  function createTrackCard(track){
    const card=document.createElement('article');card.className='track-card';card.dataset.trackId=track.id;
    const img=document.createElement('img');img.className='track-cover';img.src=client.storage.from(BUCKET).getPublicUrl(track.cover_path).data.publicUrl;img.alt='Обложка '+track.title;
    const info=document.createElement('span');info.className='track-info';
    const title=document.createElement('b');title.textContent=track.title;
    const artist=document.createElement('small');addArtistBadge(artist,track.artist||'VAYRONA');
    const duration=document.createElement('small');duration.className='track-duration';duration.textContent='Нажми, чтобы слушать';const monthly=document.createElement('small');monthly.className='track-monthly-plays';monthly.textContent='За '+getMonthlyLabel()+': '+Number(track.monthly_play_count||0).toLocaleString('ru-RU')+' прослушиваний';info.append(title,artist,duration,monthly);
    const like=document.createElement('button');like.type='button';like.className='track-favorite'+(favorites.has(track.id)?' is-favorite':'');like.dataset.favoriteId=track.id;like.setAttribute('aria-label',favorites.has(track.id)?'Убрать из избранного':'Добавить в избранное');like.setAttribute('aria-pressed',String(favorites.has(track.id)));like.innerHTML='<svg viewBox="0 0 24 24"><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z"/></svg>';
    const report=document.createElement('button');report.type='button';report.className='track-report';report.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/></svg>';report.title='Пожаловаться на песню';report.setAttribute('aria-label','Пожаловаться на песню');report.addEventListener('click',event=>{event.stopPropagation();reportContent('track',track.id,track.title)});
    const play=document.createElement('button');play.type='button';play.className='track-play';play.dataset.trackPlay='';play.setAttribute('aria-label','Слушать '+track.title);play.innerHTML='<svg viewBox="0 0 24 24"><path d="m9 6 10 6-10 6z"/></svg>';
    card.append(img,info,like,report,play);return card
  }
  function renderTracks(){
    const home=$('musicCatalog'),search=$('searchTracks'),liked=$('favoriteTracks');home.replaceChildren();search.replaceChildren();liked.replaceChildren();$('trackCount').textContent=tracks.length+' ТРЕКОВ';
    if(!tracks.length){const empty=document.createElement('p');empty.className='empty-note';empty.textContent='Пока нет опубликованных песен.';home.append(empty);$('favoriteEmpty').classList.remove('hidden');return}
    const likedTracks=tracks.filter(track=>favorites.has(track.id));tracks.forEach(track=>{home.append(createTrackCard(track));search.append(createTrackCard(track))});likedTracks.forEach(track=>liked.append(createTrackCard(track)));$('favoriteEmpty').classList.toggle('hidden',likedTracks.length>0);filterTracks($('searchInput').value)
  }
  function avatarPublicUrl(path){return client.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl}
  function applyAvatar(element,userId,fallback='П'){
    if(!element)return;const record=userAvatars.get(userId);element.replaceChildren();
    if(record?.avatar_path){const img=document.createElement('img');img.className='avatar-photo';img.src=avatarPublicUrl(record.avatar_path);img.alt='Фото профиля';img.loading='lazy';img.onerror=()=>{img.remove();element.textContent=(fallback||'П').slice(0,1).toUpperCase()};element.append(img)}
    else element.textContent=(fallback||'П').slice(0,1).toUpperCase();
    element.classList.toggle('has-avatar',!!record?.avatar_path);
  }
  async function loadUserAvatars(){
    const {data,error}=await client.from('user_avatars').select('user_id,avatar_path');
    if(error){console.warn('Avatar list error:',error);return}
    userAvatars=new Map((data||[]).map(row=>[row.user_id,row]));refreshVisibleAvatars();
  }
  function refreshVisibleAvatars(){
    const username=$('sideUsername')?.textContent||'Пользователь';
    applyAvatar($('sideAvatar'),currentUser?.id,username);
    applyAvatar($('topAvatar'),currentUser?.id,username);
    applyAvatar($('profileAvatar'),currentUser?.id,username);
    document.querySelectorAll('.chat-message').forEach(node=>{const uid=node.dataset.userId;if(uid){const target=node.querySelector('.chat-message-avatar');const name=node.querySelector('.chat-message-meta b')?.textContent||'П';applyAvatar(target,uid,name)}});
  }
  async function uploadProfileAvatar(){
    const input=$('avatarInput'),file=input.files?.[0];if(!file)return toast('Сначала выбери фотографию.');
    if(!currentUser?.id)return toast('Войди в аккаунт, чтобы добавить фото.');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))return toast('Подойдут JPG, PNG или WebP.');
    if(file.size>5*1024*1024)return toast('Размер фотографии — не больше 5 МБ.');
    const button=$('avatarUploadButton'),status=$('avatarStatus'),ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[file.type];
    const old=userAvatars.get(currentUser.id)?.avatar_path;const path=currentUser.id+'/'+Date.now()+'.'+ext;
    button.disabled=true;status.textContent='Загружаем фотографию…';
    try{
      const upload=await client.storage.from(AVATAR_BUCKET).upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type});
      if(upload.error)throw upload.error;
      const saved=await client.from('user_avatars').upsert({user_id:currentUser.id,avatar_path:path,updated_at:new Date().toISOString()},{onConflict:'user_id'});
      if(saved.error){await client.storage.from(AVATAR_BUCKET).remove([path]);throw saved.error}
      userAvatars.set(currentUser.id,{user_id:currentUser.id,avatar_path:path});refreshVisibleAvatars();
      if(old&&old!==path)await client.storage.from(AVATAR_BUCKET).remove([old]);
      input.value='';status.textContent='Фотография профиля обновлена.';toast('Аватар обновлён.');await loadChat();
    }catch(error){console.error('Avatar upload failed:',error);status.textContent='Не удалось загрузить фото. Попробуй ещё раз.';toast('Не удалось сохранить фотографию.')}
    finally{button.disabled=false}
  }
  async function loadMySupportRequests(){
    if(!currentUser?.id)return;const list=$('mySupportHistory');if(!list)return;
    const {data,error}=await client.from('support_requests').select('id,request_type,subject,message,status,admin_reply,created_at,reviewed_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(15);
    if(error){console.error('Support history error:',error);list.innerHTML='<p class="empty-note">Не удалось загрузить обращения.</p>';return}
    const open=(data||[]).find(row=>row.status==='open');$('supportOpenNotice').classList.toggle('hidden',!open);$('supportRequestForm').classList.toggle('hidden',!!open);
    if(open)$('supportOpenNotice').textContent='У тебя уже есть обращение «'+open.subject+'». Новое можно отправить после того, как VAYRONA рассмотрит текущее.';
    list.replaceChildren();if(!data?.length){const empty=document.createElement('p');empty.className='empty-note';empty.textContent='Здесь будут отображаться твои обращения и ответы.';list.append(empty);return}
    data.forEach(row=>{const card=document.createElement('article');card.className='support-history-card';const title=document.createElement('b');title.textContent=row.subject;const status=document.createElement('span');status.className='support-status '+(row.status==='open'?'is-open':'is-reviewed');status.textContent=row.status==='open'?'Ожидает рассмотрения':'Рассмотрено';const message=document.createElement('p');message.textContent=row.message;const meta=document.createElement('small');meta.textContent=(row.request_type==='problem'?'Проблема':'Предложение')+' · '+new Date(row.created_at).toLocaleString('ru-RU');card.append(title,status,message,meta);if(row.admin_reply){const reply=document.createElement('p');reply.className='support-admin-reply';reply.textContent='Ответ VAYRONA: '+row.admin_reply;card.append(reply)}list.append(card)});
  }
  async function submitSupportRequest(event){
    event.preventDefault();if(!currentUser?.id)return toast('Войди в аккаунт, чтобы обратиться в поддержку.');
    const type=$('supportType').value,subject=$('supportSubject').value.trim(),message=$('supportMessage').value.trim();
    if(subject.length<3||message.length<20)return toast('Добавь тему и подробнее опиши обращение (минимум 20 символов).');
    const button=$('supportSubmit');button.disabled=true;button.textContent='Отправляем…';
    const {error}=await client.from('support_requests').insert({user_id:currentUser.id,username:$('sideUsername').textContent,request_type:type,subject,message});
    button.disabled=false;button.textContent='Отправить обращение';
    if(error){console.error('Support submit failed:',error);if(error.code==='23505'||error.message?.includes('support_one_open_request_per_user')){toast('Сначала дождись рассмотрения предыдущего обращения.');await loadMySupportRequests();return}toast('Не удалось отправить обращение. Попробуй позже.');return}
    $('supportRequestForm').reset();toast('Обращение отправлено в поддержку.');await loadMySupportRequests();
  }
  async function loadAdminSupportRequests(){
    if(currentUser?.id!==ADMIN_ID)return;const list=$('adminSupportList');list.innerHTML='<p class="empty-note">Загружаем обращения…</p>';
    const {data,error}=await client.from('support_requests').select('id,user_id,username,request_type,subject,message,status,admin_reply,created_at').order('created_at',{ascending:false}).limit(100);
    if(error){console.error('Admin support load failed:',error);list.innerHTML='<p class="empty-note">Не удалось загрузить обращения.</p>';return}
    $('supportCount').textContent=String((data||[]).filter(row=>row.status==='open').length);list.replaceChildren();
    if(!data?.length){list.innerHTML='<p class="empty-note">Обращений пока нет.</p>';return}
    data.forEach(row=>{const card=document.createElement('article');card.className='admin-support-card';const heading=document.createElement('div');heading.className='support-admin-heading';const title=document.createElement('b');title.textContent=row.subject;const status=document.createElement('span');status.className='support-status '+(row.status==='open'?'is-open':'is-reviewed');status.textContent=row.status==='open'?'Ожидает':'Рассмотрено';heading.append(title,status);const meta=document.createElement('small');meta.textContent='@'+row.username+' · '+(row.request_type==='problem'?'Проблема':'Предложение')+' · '+new Date(row.created_at).toLocaleString('ru-RU');const message=document.createElement('p');message.textContent=row.message;card.append(heading,meta,message);
      if(row.status==='open'){const reply=document.createElement('textarea');reply.rows=2;reply.maxLength=2000;reply.placeholder='Ответ пользователю (необязательно)…';reply.className='admin-support-reply-input';const button=document.createElement('button');button.type='button';button.className='small-admin-action';button.textContent='Рассмотрено';button.addEventListener('click',async()=>{button.disabled=true;const {error}=await client.from('support_requests').update({status:'reviewed',admin_reply:reply.value.trim()||null,reviewed_at:new Date().toISOString(),reviewed_by:currentUser.id}).eq('id',row.id).eq('status','open');if(error){console.error(error);button.disabled=false;toast('Не удалось обновить обращение.');return}toast('Обращение отмечено как рассмотренное.');await loadAdminSupportRequests()});card.append(reply,button)}
      else if(row.admin_reply){const answer=document.createElement('p');answer.className='support-admin-reply';answer.textContent='Ответ: '+row.admin_reply;card.append(answer)}
      list.append(card)
    });
  }
  function renderPlaylistSidebar(){
    const host=$('sidebarPlaylistContent');if(!host)return;host.replaceChildren();
    if(!userPlaylist){const empty=document.createElement('div');empty.className='playlist-empty';empty.innerHTML='<span class="playlist-empty-icon">♫</span><span>Создай свой<br>плейлист</span>';host.append(empty);return}
    const button=document.createElement('button');button.type='button';button.className='sidebar-playlist-link';button.dataset.playlistOpen='';const cover=document.createElement('span');cover.className='sidebar-playlist-cover';cover.textContent='♫';const label=document.createElement('span');label.className='sidebar-playlist-label';const title=document.createElement('b');title.textContent=userPlaylist.name;const meta=document.createElement('small');meta.textContent=playlistTracks.length+' песен';label.append(title,meta);button.append(cover,label);host.append(button);
  }
  function renderPlaylistDetail(){
    const title=$('playlistPageTitle');if(title)title.textContent=userPlaylist?.name||'Мой плейлист';const count=$('playlistTrackCount');if(count)count.textContent=playlistTracks.length+' '+(playlistTracks.length===1?'песня':(playlistTracks.length>=2&&playlistTracks.length<=4?'песни':'песен'));
    const list=$('playlistTrackList');if(!list)return;list.replaceChildren();
    if(!userPlaylist){const empty=document.createElement('p');empty.className='empty-note';empty.textContent='Создай плейлист во вкладке «Коллекция».';list.append(empty);return}
    if(!playlistTracks.length){const empty=document.createElement('div');empty.className='empty-collection playlist-empty-state';empty.innerHTML='<div class="empty-icon">♫</div><h2>Плейлист пока пуст</h2><p>Открой любую песню и нажми «Добавить в плейлист».</p>';list.append(empty);return}
    playlistTracks.forEach((track,index)=>{const card=createTrackCard(track);card.classList.add('playlist-track-row');card.dataset.playlistTrackId=track.id;const order=document.createElement('span');order.className='playlist-track-order';order.textContent=String(index+1).padStart(2,'0');const handle=document.createElement('button');handle.type='button';handle.className='playlist-drag-handle';handle.setAttribute('aria-label','Перетащить песню '+track.title);handle.title='Зажми и перетащи, чтобы изменить порядок';handle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01"/></svg>';const remove=document.createElement('button');remove.type='button';remove.className='playlist-remove-track';remove.dataset.removePlaylistTrack=track.id;remove.textContent='Убрать';card.prepend(handle,order);card.append(remove);list.append(card)});
  }
  let playlistDragCard=null, playlistDragMoved=false;
  const playlistList=$('playlistTrackList');
  if(playlistList){
    playlistList.addEventListener('pointerdown',event=>{
      const handle=event.target.closest('.playlist-drag-handle');if(!handle)return;
      const card=handle.closest('[data-playlist-track-id]');if(!card)return;
      playlistDragCard=card;playlistDragMoved=false;card.classList.add('is-dragging');event.preventDefault();
    });
    document.addEventListener('pointermove',event=>{
      if(!playlistDragCard)return;
      const over=document.elementFromPoint(event.clientX,event.clientY)?.closest('#playlistTrackList [data-playlist-track-id]');
      if(!over||over===playlistDragCard)return;
      const rect=over.getBoundingClientRect();const before=event.clientY<rect.top+rect.height/2;
      playlistList.insertBefore(playlistDragCard,before?over:over.nextSibling);playlistDragMoved=true;
      [...playlistList.querySelectorAll('[data-playlist-track-id]')].forEach((node,index)=>{const number=node.querySelector('.playlist-track-order');if(number)number.textContent=String(index+1).padStart(2,'0')});
    },{passive:true});
    document.addEventListener('pointerup',async()=>{
      if(!playlistDragCard)return;playlistDragCard.classList.remove('is-dragging');playlistDragCard=null;
      if(!playlistDragMoved)return;
      const ids=[...playlistList.querySelectorAll('[data-playlist-track-id]')].map(node=>node.dataset.playlistTrackId);
      const byId=new Map(playlistTracks.map(track=>[track.id,track]));playlistTracks=ids.map(id=>byId.get(id)).filter(Boolean);
      const updates=await Promise.all(ids.map((id,position)=>client.from('user_playlist_tracks').update({position}).eq('playlist_id',userPlaylist.id).eq('track_id',id)));
      const failed=updates.some(result=>result.error);
      if(failed){console.error('Playlist reorder failed:',updates.filter(x=>x.error));toast('Не удалось сохранить порядок.');await loadPlaylist();return}
      toast('Порядок песен сохранён.');
    });
    document.addEventListener('pointercancel',()=>{if(playlistDragCard){playlistDragCard.classList.remove('is-dragging');playlistDragCard=null;loadPlaylist()}});
  }
  async function loadPlaylist(){
    if(!currentUser?.id){userPlaylist=null;playlistTracks=[];renderPlaylistSidebar();renderPlaylistDetail();return}
    const {data,error}=await client.from('user_playlists').select('id,user_id,name,created_at,updated_at').eq('user_id',currentUser.id).maybeSingle();
    if(error){console.error('Playlist load failed:',error);toast('Не удалось обновить плейлист.');return}
    userPlaylist=data||null;playlistTracks=[];
    if(userPlaylist){
      const result=await client.from('user_playlist_tracks').select('track_id,position,added_at,track:music_tracks(id,title,artist,cover_path,audio_path,created_at)').eq('playlist_id',userPlaylist.id).order('position',{ascending:true}).order('added_at',{ascending:true});
      if(result.error){console.error('Playlist tracks load failed:',result.error);toast('Не удалось загрузить песни плейлиста.')}
      else playlistTracks=(result.data||[]).map(row=>row.track).filter(Boolean);
    }
    renderPlaylistSidebar();renderPlaylistDetail();
    $('createPlaylistPanel')?.classList.toggle('hidden',!!userPlaylist);
    $('playlistCreatedPanel')?.classList.toggle('hidden',!userPlaylist);
    if(userPlaylist)$('playlistNameDisplay').textContent=userPlaylist.name;
  }
  async function createPlaylist(event){
    event.preventDefault();if(!currentUser?.id)return toast('Войди в аккаунт, чтобы создать плейлист.');
    if(userPlaylist){toast('У тебя уже есть один плейлист.');return}
    const name=$('playlistNameInput').value.trim();if(!name)return;
    $('createPlaylistButton').disabled=true;
    const {data,error}=await client.from('user_playlists').insert({user_id:currentUser.id,name}).select('id,user_id,name,created_at,updated_at').single();
    $('createPlaylistButton').disabled=false;
    if(error){console.error('Playlist create failed:',error);toast(error.code==='23505'?'Можно создать только один плейлист.':'Не удалось создать плейлист.');return}
    userPlaylist=data;$('playlistNameInput').value='';await loadPlaylist();toast('Плейлист создан!');
  }
  async function renamePlaylist(){
    if(!userPlaylist)return;const next=prompt('Новое название плейлиста',userPlaylist.name);if(next===null)return;
    const name=next.trim();if(!name||name.length>40){toast('Название должно быть от 1 до 40 символов.');return}
    const {error}=await client.from('user_playlists').update({name,updated_at:new Date().toISOString()}).eq('id',userPlaylist.id).eq('user_id',currentUser.id);
    if(error){console.error(error);toast('Не удалось переименовать плейлист.');return}
    await loadPlaylist();toast('Название обновлено.');
  }
  async function deletePlaylist(){
    if(!userPlaylist||!confirm('Удалить плейлист и все песни из него?'))return;
    const {error}=await client.from('user_playlists').delete().eq('id',userPlaylist.id).eq('user_id',currentUser.id);
    if(error){console.error(error);toast('Не удалось удалить плейлист.');return}
    await loadPlaylist();showPage('collection');toast('Плейлист удалён. Теперь можно создать новый.');
  }
  function startPlaylist(shuffle=false){
    if(!playlistTracks.length){toast('В плейлисте пока нет песен.');return}
    playlistQueue=[...playlistTracks];
    if(shuffle){for(let i=playlistQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[playlistQueue[i],playlistQueue[j]]=[playlistQueue[j],playlistQueue[i]]}}
    playlistQueueMode=true;waveMode=false;waveQueue=[];$('waveButton').classList.remove('active');$('waveButton').setAttribute('aria-pressed','false');$('waveCaption').textContent='Случайные песни из каталога';
    toast(shuffle?'Перемешанный плейлист запущен.':'Плейлист запущен.');playTrack(playlistQueue[0].id,true);
  }
  async function addCurrentToPlaylist(){
    if(!currentUser?.id)return toast('Войди в аккаунт, чтобы сохранять песни.');
    if(!currentTrackId)return toast('Сначала включи песню.');
    if(!userPlaylist){toast('Сначала создай плейлист во вкладке «Коллекция».');showPage('collection');$('playlistNameInput')?.focus();return}
    const {error}=await client.from('user_playlist_tracks').insert({playlist_id:userPlaylist.id,track_id:currentTrackId,position:playlistTracks.length});
    if(error){if(error.code==='23505'){toast('Эта песня уже есть в плейлисте.');return}console.error(error);toast('Не удалось добавить песню.');return}
    await loadPlaylist();toast('Песня добавлена в «'+userPlaylist.name+'».');
  }
  async function removePlaylistTrack(trackId){
    if(!userPlaylist)return;const {error}=await client.from('user_playlist_tracks').delete().eq('playlist_id',userPlaylist.id).eq('track_id',trackId);
    if(error){console.error(error);toast('Не удалось убрать песню.');return}
    await loadPlaylist();toast('Песня удалена из плейлиста.');
  }
  async function loadListeningHistory(){
    if(!currentUser?.id){listeningHistory=[];renderListeningHistory();return}
    const {data,error}=await client.from('user_listening_history').select('id,track_id,listened_at,track:music_tracks(id,title,artist,cover_path,audio_path,created_at)').eq('user_id',currentUser.id).order('listened_at',{ascending:false}).limit(30);
    if(error){console.error('Listening history load failed:',error);const cached=readLocalCache('history-'+currentUser.id);if(Array.isArray(cached))listeningHistory=cached;renderListeningHistory();return}
    listeningHistory=(data||[]).map(row=>({id:row.id,listened_at:row.listened_at,track:row.track})).filter(row=>row.track);
    writeLocalCache('history-'+currentUser.id,listeningHistory);renderListeningHistory();
  }
  function renderListeningHistory(){
    const list=$('listeningHistoryList');if(!list)return;list.replaceChildren();
    if(!listeningHistory.length){const empty=document.createElement('p');empty.className='empty-note';empty.textContent='Здесь появятся песни, которые ты дослушал.';list.append(empty);return}
    listeningHistory.slice(0,12).forEach(entry=>{const track=entry.track;const row=document.createElement('button');row.type='button';row.className='history-track-row';row.dataset.trackId=track.id;row.dataset.trackPlay='';const cover=document.createElement('img');cover.src=trackCoverUrl(track);cover.alt='';const copy=document.createElement('span');copy.className='history-track-copy';const name=document.createElement('b');name.textContent=track.title;const artist=document.createElement('small');addArtistBadge(artist,track.artist||'VAYRONA');copy.append(name,artist);const time=document.createElement('time');time.textContent=new Date(entry.listened_at).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});row.append(cover,copy,time);list.append(row)});
  }
  async function loadFavorites(){
    if(!currentUser?.id){favorites=new Set();renderTracks();return}
    const {data,error}=await client.from('user_favorites').select('track_id').eq('user_id',currentUser.id);
    if(error){
      console.error('Favorites refresh failed:',error);
      const cached=readLocalCache('favorites-'+currentUser.id);
      if(Array.isArray(cached)){favorites=new Set(cached);renderTracks();toast('Избранное восстановлено из локальной копии.')}
      else toast('Не удалось обновить избранное. Серверные данные не изменены.');
      return;
    }
    favorites=new Set((data||[]).map(row=>row.track_id));
    writeLocalCache('favorites-'+currentUser.id,[...favorites]);
    renderTracks()
  }
  async function toggleFavorite(id){
    if(!currentUser?.id){toast('Войди в аккаунт, чтобы сохранять песни.');return}
    const wasLiked=favorites.has(id);if(wasLiked)favorites.delete(id);else favorites.add(id);renderTracks();
    const result=wasLiked?await client.from('user_favorites').delete().eq('user_id',currentUser.id).eq('track_id',id):await client.from('user_favorites').insert({user_id:currentUser.id,track_id:id});
    if(result.error){if(wasLiked)favorites.add(id);else favorites.delete(id);renderTracks();console.error(result.error);toast('Не удалось изменить избранное. Изменение не сохранено.');return}
    writeLocalCache('favorites-'+currentUser.id,[...favorites]);
    toast(wasLiked?'Убрано из избранного':'Добавлено в избранное')
  }
  function getMonthStart(){const now=new Date();return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString().slice(0,10)}
  function getMonthlyLabel(){return new Date(getMonthStart()+'T00:00:00Z').toLocaleDateString('ru-RU',{month:'long',timeZone:'UTC'})}
  async function loadTracks(){
    const {data,error}=await client.from('music_tracks').select('id,title,artist,cover_path,audio_path,created_at').eq('published',true).order('created_at',{ascending:false});
    if(error){
      console.error('Catalog refresh failed:',error);
      const cached=readLocalCache('published-catalog-v1');
      if(Array.isArray(cached)&&cached.length){tracks=cached;renderTracks();toast('Нет связи с сервером. Показан последний сохранённый каталог.')}
      else toast('Не удалось обновить каталог. Данные на сервере не удалены.');
      return;
    }
    const monthStart=getMonthStart();
    const {data:counts,error:countError}=await client.from('monthly_track_plays').select('track_id,play_count').eq('month_start',monthStart);
    if(countError)console.warn('Monthly play counts unavailable:',countError);
    const countMap=new Map((counts||[]).map(row=>[row.track_id,Number(row.play_count)||0]));
    tracks=(data||[]).map(track=>({...track,monthly_play_count:countMap.get(track.id)||0}));
    writeLocalCache('published-catalog-v1',tracks);
    renderTracks();
  }

  function getWeekStart(){const now=new Date();const day=(now.getUTCDay()+6)%7;now.setUTCDate(now.getUTCDate()-day);now.setUTCHours(0,0,0,0);return now.toISOString().slice(0,10)}
  async function loadLeaderboard(){
    const list=$('leaderboardList');if(!list)return;
    const weekStart=getWeekStart();
    const {data,error}=await client.rpc('get_weekly_user_leaderboard');
    if(error){console.error(error);list.innerHTML='<p class="empty-note">Не удалось загрузить лидерборд.</p>';return}
    list.replaceChildren();
    const weekEnd=new Date(weekStart+'T00:00:00Z');weekEnd.setUTCDate(weekEnd.getUTCDate()+6);
    const heading=document.createElement('p');heading.className='leaderboard-period';heading.textContent='Неделя '+new Date(weekStart+'T00:00:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'})+' — '+weekEnd.toLocaleDateString('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'});list.append(heading);
    if(!data?.length){const empty=document.createElement('p');empty.className='empty-note';empty.textContent='На этой неделе прослушиваний пока нет. Стань первым!';list.append(empty);return}
    data.forEach((row,index)=>{
      const item=document.createElement('article');item.className='leaderboard-item leaderboard-user-item';
      const rank=document.createElement('b');rank.className='leaderboard-rank';rank.textContent=String(index+1).padStart(2,'0');
      const avatar=document.createElement('span');avatar.className='leaderboard-user-avatar';avatar.textContent=String(row.username||'П').slice(0,1).toUpperCase();
      const copy=document.createElement('div');copy.className='leaderboard-copy';
      const name=document.createElement('b');name.textContent=row.username||'Пользователь';
      const nameLine=document.createElement('div');nameLine.className='leaderboard-name-line';
      const marks=document.createElement('span');marks.className='leaderboard-user-marks';fillUserMarks(marks,row.username);
      nameLine.append(name,marks);copy.append(nameLine);
      const count=document.createElement('span');count.className='leaderboard-count';count.textContent=Number(row.play_count).toLocaleString('ru-RU')+' прослушиваний';
      item.append(rank,avatar,copy,count);list.append(item);
    });
  }
  async function submitSuggestion(event){
    event.preventDefault();if(!currentUser?.id){toast('Войди в аккаунт, чтобы предложить трек.');return}
    const title=$('suggestTitle').value.trim(),cover=$('suggestCover').files[0],file=$('suggestAudio').files[0],button=$('suggestSubmit'),message=$('suggestMessage');
    message.textContent='';message.classList.remove('success');
    if(!title||!cover||!file){message.textContent='Заполни название и выбери обложку с MP3.';return}
    if(!file.name.toLowerCase().endsWith('.mp3')){message.textContent='Нужен файл с расширением .mp3.';return}
    if(file.size>20*1024*1024||cover.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(cover.type)){message.textContent='MP3 до 20 МБ, обложка JPG/PNG/WebP до 5 МБ.';return}
    button.disabled=true;button.textContent='Отправляю…';let coverPath=null,audioPath=null;
    try{
      const id=crypto.randomUUID(),base=currentUser.id+'/'+id;
      coverPath=base+'-cover.'+((cover.type==='image/png')?'png':cover.type==='image/webp'?'webp':'jpg');audioPath=base+'.mp3';
      let result=await client.storage.from(PROPOSALS_BUCKET).upload(coverPath,cover,{contentType:cover.type,upsert:false});if(result.error)throw result.error;
      result=await client.storage.from(PROPOSALS_BUCKET).upload(audioPath,file,{contentType:'audio/mpeg',upsert:false});if(result.error)throw result.error;
      const {error}=await client.from('track_suggestions').insert({user_id:currentUser.id,username:$('sideUsername').textContent,title,cover_path:coverPath,audio_path:audioPath});
      if(error)throw error;
      $('suggestionForm').reset();message.textContent='Предложение отправлено! Владелец сможет его прослушать и рассмотреть.';message.classList.add('success');toast('Трек отправлен на рассмотрение.')
    }catch(error){console.error(error);if(coverPath)await client.storage.from(PROPOSALS_BUCKET).remove([coverPath]);if(audioPath)await client.storage.from(PROPOSALS_BUCKET).remove([audioPath]);message.textContent=error?.message||'Не удалось отправить предложение.'}
    finally{button.disabled=false;button.innerHTML='Предложить трек <span>↗</span>'}
  }
  async function loadSuggestions(){
    if(currentUser?.id!==ADMIN_ID)return;
    const list=$('suggestionsList');if(!list)return;list.innerHTML='<p class="empty-note">Загружаем предложения…</p>';
    const {data,error}=await client.from('track_suggestions').select('id,user_id,username,title,cover_path,audio_path,status,created_at').eq('status','pending').order('created_at',{ascending:true});
    if(error){console.error(error);list.innerHTML='<p class="empty-note">Не удалось загрузить предложения.</p>';return}
    $('suggestionsCount').textContent=String((data||[]).length);list.replaceChildren();
    if(!data?.length){list.innerHTML='<p class="empty-note">Новых предложений пока нет.</p>';return}
    for(const row of data){
      const card=document.createElement('article');card.className='suggestion-review-card';
      const title=document.createElement('h3');title.textContent=row.title;
      const meta=document.createElement('p');meta.className='muted';meta.textContent='От @'+row.username+' · '+new Date(row.created_at).toLocaleString('ru-RU');if(String(row.username||'').toLowerCase()==='vayrona'){const ownerBadge=document.createElement('span');ownerBadge.className='vayrona-verified blue';ownerBadge.setAttribute('aria-label','Подтверждённый автор VAYRONA');ownerBadge.innerHTML='<svg viewBox="0 0 24 24"><path class="badge-rosette" d="M12 1.5 14.2 3l2.7-.3 1.2 2.4 2.5 1.1-.3 2.8 1.5 2.2-1.5 2.2.3 2.7-2.5 1.2-1.2 2.4-2.7-.3-2.2 1.5-2.2-1.5-2.7.3-1.2-2.4-2.5-1.2.3-2.7L2.2 12l1.5-2.2-.3-2.8 2.5-1.1 1.2-2.4 2.7.3z"/><path class="badge-check" d="m7.8 12.2 2.7 2.7 5.8-6"/></svg>';meta.append(' ',ownerBadge)}
      const coverResult=await client.storage.from(PROPOSALS_BUCKET).createSignedUrl(row.cover_path,3600);
      const cover=document.createElement('img');cover.className='suggestion-review-cover';cover.alt='Обложка '+row.title;if(!coverResult.error)cover.src=coverResult.data.signedUrl;
      const audioResult=await client.storage.from(PROPOSALS_BUCKET).createSignedUrl(row.audio_path,3600);
      const player=document.createElement('audio');player.controls=true;player.preload='none';if(!audioResult.error)player.src=audioResult.data.signedUrl;
      const actions=document.createElement('div');actions.className='suggestion-review-actions';
      const approve=document.createElement('button');approve.type='button';approve.className='primary-btn';approve.textContent='Выпустить';
      const reject=document.createElement('button');reject.type='button';reject.className='secondary-admin-btn';reject.textContent='Отклонить';
      approve.addEventListener('click',()=>reviewSuggestion(row,'approved',approve,reject));
      reject.addEventListener('click',()=>reviewSuggestion(row,'rejected',approve,reject));
      actions.append(approve,reject);card.append(cover,title,meta,player,actions);list.append(card)
    }
  }
  async function reviewSuggestion(row,status,approve,reject){
    if(currentUser?.id!==ADMIN_ID)return;
    approve.disabled=true;reject.disabled=true;
    let coverPath=null,audioPath=null;
    try{
      if(status==='approved'){
        const [coverDownload,audioDownload]=await Promise.all([client.storage.from(PROPOSALS_BUCKET).download(row.cover_path),client.storage.from(PROPOSALS_BUCKET).download(row.audio_path)]);
        if(coverDownload.error)throw coverDownload.error;if(audioDownload.error)throw audioDownload.error;
        const id=crypto.randomUUID();coverPath='covers/'+id+'-cover';audioPath='audio/'+id+'.mp3';
        let result=await client.storage.from(BUCKET).upload(coverPath,coverDownload.data,{contentType:coverDownload.data.type||'image/jpeg',upsert:false});if(result.error)throw result.error;
        result=await client.storage.from(BUCKET).upload(audioPath,audioDownload.data,{contentType:'audio/mpeg',upsert:false});if(result.error)throw result.error;
        const {error:insertError}=await client.from('music_tracks').insert({title:row.title,artist:row.username,cover_path:coverPath,audio_path:audioPath,published_by:currentUser.id});if(insertError)throw insertError;
      }
      const {error}=await client.from('track_suggestions').update({status,reviewed_at:new Date().toISOString(),reviewed_by:currentUser.id}).eq('id',row.id);if(error)throw error;
      await client.storage.from(PROPOSALS_BUCKET).remove([row.cover_path,row.audio_path]);
      toast(status==='approved'?'Песня опубликована!':'Предложение отклонено.');await Promise.all([loadSuggestions(),loadTracks()])
    }catch(error){console.error(error);if(coverPath)await client.storage.from(BUCKET).remove([coverPath]);if(audioPath)await client.storage.from(BUCKET).remove([audioPath]);toast(error?.message||'Не удалось обработать предложение.');approve.disabled=false;reject.disabled=false}
  }

  client.channel('public-music-catalog').on('postgres_changes',{event:'*',schema:'public',table:'music_tracks'},()=>loadTracks()).subscribe();
  client.channel('monthly-track-play-counts').on('postgres_changes',{event:'*',schema:'public',table:'monthly_track_plays'},()=>{loadTracks();if(isOwner()&&!$('adminStatsPanel').classList.contains('hidden'))loadAdminStats()}).subscribe();
  client.channel('weekly-track-leaderboard').on('postgres_changes',{event:'*',schema:'public',table:'weekly_track_plays'},()=>{loadLeaderboard();if(isOwner()&&!$('adminStatsPanel').classList.contains('hidden'))loadAdminStats()}).subscribe();
  client.channel('track-proposal-updates').on('postgres_changes',{event:'*',schema:'public',table:'track_suggestions'},()=>{if(currentUser?.id===ADMIN_ID){loadSuggestions();loadAdminStats()}}).subscribe();
  client.channel('vayrona-announcements').on('postgres_changes',{event:'*',schema:'public',table:'admin_announcements'},()=>loadAnnouncements()).subscribe();
  client.channel('vayrona-reports').on('postgres_changes',{event:'*',schema:'public',table:'user_reports'},()=>{if(isOwner()){loadAdminStats();if(!$('adminReportsPanel').classList.contains('hidden'))loadAdminReports()}}).subscribe();

  function isOwner(){return currentUser?.id===ADMIN_ID}
  async function loadOwnerProfileStats(){
    if(!isOwner())return;const value=$('profileRegisteredCount');if(!value)return;value.textContent='…';
    const {data,error}=await client.rpc('admin_dashboard_stats');
    if(error){console.error('Profile stats:',error);value.textContent='—';return}
    value.textContent=Number(data?.users_total||0).toLocaleString('ru-RU');
  }
  async function loadAdminStats(){
    if(!isOwner())return;const grid=$('adminStatsGrid');grid.innerHTML='<p class="empty-note">Загружаем статистику…</p>';
    const {data,error}=await client.rpc('admin_dashboard_stats');if(error){console.error(error);grid.innerHTML='<p class="empty-note">Не удалось загрузить статистику.</p>';return}
    const labels=[['users_total','Пользователей'],['tracks_total','Опубликовано песен'],['plays_today','Прослушиваний сегодня'],['plays_week','Прослушиваний за неделю'],['plays_month','Прослушиваний за месяц'],['suggestions_pending','Ожидают предложений'],['reports_open','Открытых жалоб']];
    grid.replaceChildren();labels.forEach(([key,label])=>{const card=document.createElement('article');card.className='admin-stat-card';const value=document.createElement('b');value.textContent=Number(data?.[key]||0).toLocaleString('ru-RU');const caption=document.createElement('span');caption.textContent=label;card.append(value,caption);grid.append(card)})
  }
  async function loadAdminTracks(){
    if(!isOwner())return;const list=$('adminTracksList');list.innerHTML='<p class="empty-note">Загружаем песни…</p>';
    const {data,error}=await client.from('music_tracks').select('id,title,artist,cover_path,audio_path,published,created_at').order('created_at',{ascending:false});
    if(error){console.error(error);list.innerHTML='<p class="empty-note">Не удалось загрузить песни.</p>';return}
    list.replaceChildren();if(!data?.length){list.innerHTML='<p class="empty-note">Пока нет песен.</p>';return}
    data.forEach(track=>{
      const row=document.createElement('article');row.className='admin-track-row';
      const title=document.createElement('input');title.value=track.title;title.maxLength=100;title.setAttribute('aria-label','Название песни');
      const artist=document.createElement('input');artist.value=track.artist;artist.maxLength=100;artist.setAttribute('aria-label','Автор песни');
      const status=document.createElement('span');status.className='admin-record-status';status.textContent=track.published?'Опубликована':'Скрыта';
      const actions=document.createElement('div');actions.className='admin-record-actions';
      const save=document.createElement('button');save.className='small-admin-action';save.type='button';save.textContent='Сохранить';
      save.addEventListener('click',async()=>{save.disabled=true;const {error}=await client.from('music_tracks').update({title:title.value.trim(),artist:artist.value.trim()}).eq('id',track.id);save.disabled=false;if(error){toast('Не удалось изменить песню.');console.error(error)}else{toast('Изменения сохранены.');await loadTracks()}});
      const toggle=document.createElement('button');toggle.className='small-admin-action';toggle.type='button';toggle.textContent=track.published?'Скрыть':'Вернуть';
      toggle.addEventListener('click',async()=>{toggle.disabled=true;const {error}=await client.from('music_tracks').update({published:!track.published}).eq('id',track.id);if(error){toggle.disabled=false;toast('Не удалось изменить статус.');return}toast(track.published?'Песня скрыта из каталога.':'Песня снова опубликована.');await Promise.all([loadAdminTracks(),loadTracks()])});
      const remove=document.createElement('button');remove.className='small-admin-action danger-admin-action';remove.type='button';remove.textContent='Удалить';
      remove.addEventListener('click',async()=>{if(!confirm('Удалить песню «'+track.title+'» без возможности восстановления?'))return;remove.disabled=true;const {error}=await client.from('music_tracks').delete().eq('id',track.id);if(error){remove.disabled=false;toast('Не удалось удалить песню.');console.error(error);return}await client.storage.from(BUCKET).remove([track.cover_path,track.audio_path]);toast('Песня удалена.');await Promise.all([loadAdminTracks(),loadTracks()])});
      actions.append(save,toggle,remove);row.append(title,artist,status,actions);list.append(row)
    })
  }
  async function loadAdminUsers(){
    if(!isOwner())return;const list=$('adminUsersList');list.innerHTML='<p class="empty-note">Загружаем пользователей…</p>';
    const {data,error}=await client.rpc('admin_list_users');if(error){console.error(error);list.innerHTML='<p class="empty-note">Не удалось загрузить пользователей.</p>';return}
    list.replaceChildren();if(!data?.length){list.innerHTML='<p class="empty-note">Пользователей пока нет.</p>';return}
    data.forEach(user=>{
      const row=document.createElement('article');row.className='admin-user-row';
      const heading=document.createElement('div');heading.className='admin-user-heading';const name=document.createElement('b');name.textContent='@'+user.username;const date=document.createElement('small');date.textContent='С нами с '+new Date(user.created_at).toLocaleDateString('ru-RU');heading.append(name,date);
      if(user.user_id===ADMIN_ID){const ownerNote=document.createElement('small');ownerNote.className='admin-record-status';ownerNote.textContent='Аккаунт владельца — ограничения недоступны';row.append(heading,ownerNote);list.append(row);return}
      const warning=document.createElement('input');warning.maxLength=300;warning.placeholder='Текст предупреждения (необязательно)';warning.value=user.warning_note||'';
      const actions=document.createElement('div');actions.className='admin-record-actions admin-user-actions';
      const save=document.createElement('button');save.type='button';save.className='small-admin-action';save.textContent='Сохранить предупреждение';
      save.addEventListener('click',()=>saveRestriction(user,warning.value,null));
      const block=[['1 час',1],['24 часа',24],['7 дней',168]];
      block.forEach(([label,hours])=>{const btn=document.createElement('button');btn.type='button';btn.className='small-admin-action';btn.textContent=label;btn.addEventListener('click',()=>saveRestriction(user,warning.value,new Date(Date.now()+hours*3600000).toISOString())) ;actions.append(btn)});
      const unblock=document.createElement('button');unblock.type='button';unblock.className='small-admin-action';unblock.textContent='Снять блок';unblock.addEventListener('click',()=>saveRestriction(user,warning.value,''));
      const current=document.createElement('small');current.className='admin-record-status';current.textContent=user.blocked_until&&new Date(user.blocked_until)>new Date()?'Ограничен до '+new Date(user.blocked_until).toLocaleString('ru-RU'):'Без блокировки';
      actions.append(save,unblock);row.append(heading,current,warning,actions);list.append(row)
    })
  }
  async function saveRestriction(user,warning,blockedUntil){
    if(!isOwner())return;const payload={user_id:user.user_id,username:user.username,warning_note:warning.trim()||null,updated_by:currentUser.id,updated_at:new Date().toISOString()};
    if(blockedUntil!==null)payload.blocked_until=blockedUntil||null;else payload.blocked_until=user.blocked_until||null;
    const {error}=await client.from('admin_user_restrictions').upsert(payload,{onConflict:'user_id'});if(error){console.error(error);toast('Не удалось сохранить ограничение.');return}toast(blockedUntil===''?'Блокировка снята.':blockedUntil?'Ограничение установлено.':'Предупреждение сохранено.');await loadAdminUsers()
  }
  async function loadAdminAnnouncements(){
    if(!isOwner())return;const list=$('adminAnnouncementsList');list.innerHTML='<p class="empty-note">Загружаем объявления…</p>';
    const {data,error}=await client.from('admin_announcements').select('id,title,message,active,created_at').order('created_at',{ascending:false}).limit(30);
    if(error){console.error(error);list.innerHTML='<p class="empty-note">Не удалось загрузить объявления.</p>';return}
    list.replaceChildren();if(!data?.length){list.innerHTML='<p class="empty-note">Объявлений пока нет.</p>';return}
    data.forEach(item=>{const card=document.createElement('article');card.className='admin-report-card';const title=document.createElement('b');title.textContent=item.title;const message=document.createElement('p');message.textContent=item.message;const meta=document.createElement('small');meta.textContent=(item.active?'Активно':'Скрыто')+' · '+new Date(item.created_at).toLocaleString('ru-RU');card.append(title,message,meta);if(item.active){const btn=document.createElement('button');btn.type='button';btn.className='small-admin-action';btn.textContent='Скрыть';btn.addEventListener('click',async()=>{const {error}=await client.from('admin_announcements').update({active:false}).eq('id',item.id);if(error){toast('Не удалось скрыть объявление.');return}await Promise.all([loadAdminAnnouncements(),loadAnnouncements()])});card.append(btn)}list.append(card)})
  }
  async function publishAnnouncement(event){
    event.preventDefault();if(!isOwner())return;const title=$('announcementTitle').value.trim(),message=$('announcementMessage').value.trim(),button=$('announcementSubmit');
    if(!title||!message)return;button.disabled=true;const {error}=await client.from('admin_announcements').insert({title,message,created_by:currentUser.id});
    button.disabled=false;if(error){console.error(error);$('announcementStatus').textContent='Не удалось опубликовать объявление.';return}
    $('announcementForm').reset();$('announcementStatus').textContent='Объявление опубликовано для всех.';$('announcementStatus').classList.add('success');await Promise.all([loadAdminAnnouncements(),loadAnnouncements(),loadAdminStats()]);toast('Объявление отправлено всем пользователям.')
  }

  function subscribeToNotifications(){
    if(!currentUser?.id)return;
    if(notificationsChannel)client.removeChannel(notificationsChannel);
    notificationsChannel=client.channel('vayrona-user-notifications-'+currentUser.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'user_notifications',filter:'user_id=eq.'+currentUser.id},payload=>{loadNotifications();if(payload.eventType==='INSERT'){loadPremieres();loadTracks()}})
      .subscribe();
  }
  function renderNotifications(){
    const list=$('notificationsList');if(!list)return;
    const unread=notifications.filter(item=>!item.read_at).length;
    $('notificationsCount').textContent=unread>99?'99+':String(unread);
    $('notificationsCount').classList.toggle('hidden',unread===0);
    list.replaceChildren();
    if(!notifications.length){const empty=document.createElement('p');empty.className='empty-note';empty.textContent='Пока уведомлений нет. Здесь появятся объявления и премьеры.';list.append(empty);return}
    notifications.forEach(item=>{
      const button=document.createElement('button');button.type='button';button.className='notification-item'+(item.read_at?'':' is-unread');button.dataset.notificationId=item.id;
      const icon=document.createElement('span');icon.className='notification-item-icon';icon.textContent=(item.notification_type==='premiere_release'||item.notification_type==='premiere_scheduled')?'♫':'✦';
      const copy=document.createElement('span');copy.className='notification-item-copy';
      const title=document.createElement('b');title.textContent=item.title;
      const message=document.createElement('span');message.textContent=item.message;
      const meta=document.createElement('small');meta.textContent=new Date(item.created_at).toLocaleString('ru-RU');
      copy.append(title,message,meta);const marker=document.createElement('i');marker.className='notification-unread-dot';button.append(icon,copy,marker);list.append(button);
    });
  }
  async function loadNotifications(){
    if(!currentUser?.id)return;
    const {data,error}=await client.from('user_notifications').select('id,notification_type,title,message,target_page,created_at,read_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(50);
    if(error){console.warn('Notifications:',error);return}
    notifications=data||[];renderNotifications();
  }
  async function openNotification(id){
    const item=notifications.find(row=>row.id===id);if(!item)return;
    if(!item.read_at){const {error}=await client.from('user_notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',currentUser.id);if(error)console.warn(error);else item.read_at=new Date().toISOString()}
    renderNotifications();const page=['home','collection','profile','support','leaderboard'].includes(item.target_page)?item.target_page:'home';showPage(page);
  }
  async function markAllNotificationsRead(){
    if(!currentUser?.id)return;const {error}=await client.from('user_notifications').update({read_at:new Date().toISOString()}).eq('user_id',currentUser.id).is('read_at',null);
    if(error){toast('Не удалось отметить уведомления.');return}
    notifications=notifications.map(item=>({...item,read_at:item.read_at||new Date().toISOString()}));renderNotifications();toast('Все уведомления прочитаны.');
  }
  function releaseCountdown(value){
    const ms=new Date(value).getTime()-Date.now();if(ms<=0)return 'Релиз уже наступил';
    const days=Math.floor(ms/86400000),hours=Math.floor(ms%86400000/3600000),minutes=Math.floor(ms%3600000/60000);
    if(days)return 'До релиза '+days+' дн. '+hours+' ч.';
    if(hours)return 'До релиза '+hours+' ч. '+minutes+' мин.';
    return 'До релиза '+Math.max(1,minutes)+' мин.';
  }
  function renderPremieres(){
    const banner=$('premieresBanner');if(!banner)return;banner.replaceChildren();
    if(!premieres.length){banner.classList.add('hidden');if(isOwner())renderOwnerPremieres();return}
    const heading=document.createElement('div');heading.className='premieres-heading';heading.innerHTML='<span class="eyebrow">СКОРО В VAYRONA</span><b>Ближайшие премьеры</b>';banner.append(heading);
    premieres.forEach(item=>{
      const card=document.createElement('article');card.className='premiere-card';
      const image=document.createElement('img');image.src=client.storage.from(BUCKET).getPublicUrl(item.cover_path).data.publicUrl;image.alt='Обложка '+item.title;
      const copy=document.createElement('div');copy.className='premiere-card-copy';
      const tag=document.createElement('small');tag.textContent='БУДУЩИЙ РЕЛИЗ';
      const title=document.createElement('b');title.textContent=item.title;
      const artist=document.createElement('span');artist.textContent=item.artist||'VAYRONA';
      const countdown=document.createElement('strong');countdown.textContent=releaseCountdown(item.release_at);countdown.dataset.releaseAt=item.release_at;
      copy.append(tag,title,artist,countdown);card.append(image,copy);banner.append(card);
    });
    banner.classList.remove('hidden');if(isOwner())renderOwnerPremieres();
  }
  async function loadPremieres(){
    const {error:releaseError}=await client.rpc('release_due_premieres');if(releaseError)console.warn('Premiere release check:',releaseError);
    const {data,error}=await client.from('music_premieres').select('id,title,artist,cover_path,release_at,status,created_at').eq('status','scheduled').gt('release_at',new Date().toISOString()).order('release_at',{ascending:true});
    if(error){console.warn('Premieres:',error);return}
    premieres=data||[];renderPremieres();
  }
  function renderOwnerPremieres(){
    const list=$('ownerPremieresList');if(!list||!isOwner())return;list.replaceChildren();
    if(!premieres.length){const note=document.createElement('p');note.className='empty-note';note.textContent='Запланированных премьер пока нет.';list.append(note);return}
    premieres.forEach(item=>{const row=document.createElement('div');row.className='owner-premiere-row';const title=document.createElement('b');title.textContent=item.title;const time=document.createElement('small');time.textContent=new Date(item.release_at).toLocaleString('ru-RU');row.append(title,time);list.append(row)})
  }
  async function publishPremiere(event){
    event.preventDefault();if(!isOwner()){toast('Нет доступа к премьерам.');return}
    const title=$('premiereTitle').value.trim(),artist=$('premiereArtist').value.trim(),cover=$('premiereCover').files[0],audioFile=$('premiereAudio').files[0],releaseAt=new Date($('premiereDate').value);
    const status=$('premiereMessage');status.textContent='';status.classList.remove('success');
    if(!title||!artist||artist.length>80||!cover||!audioFile||!Number.isFinite(releaseAt.getTime())){status.textContent='Укажи название, автора (до 80 символов), обложку, MP3 и дату.';return}
    if(releaseAt.getTime()<Date.now()+60000){status.textContent='Выбери время минимум через минуту.';return}
    if(!/\.mp3$/i.test(audioFile.name)||audioFile.size>20*1024*1024||cover.size>5*1024*1024){status.textContent='Нужен MP3 до 20 МБ и обложка до 5 МБ.';return}
    $('premiereSubmit').disabled=true;status.textContent='Загружаем файлы…';
    const key='premieres/'+crypto.randomUUID(),coverPath=key+'-cover.'+cover.name.split('.').pop().toLowerCase(),audioPath=key+'.mp3';
    const storage=client.storage.from(BUCKET);
    const coverUpload=await storage.upload(coverPath,cover,{upsert:false,contentType:cover.type||'image/jpeg'});
    if(coverUpload.error){status.textContent='Не удалось загрузить обложку: '+coverUpload.error.message;$('premiereSubmit').disabled=false;return}
    const audioUpload=await storage.upload(audioPath,audioFile,{upsert:false,contentType:'audio/mpeg'});
    if(audioUpload.error){await storage.remove([coverPath]);status.textContent='Не удалось загрузить MP3: '+audioUpload.error.message;$('premiereSubmit').disabled=false;return}
    const {error}=await client.from('music_premieres').insert({title,artist,cover_path:coverPath,audio_path:audioPath,release_at:releaseAt.toISOString(),created_by:currentUser.id});
    if(error){await storage.remove([coverPath,audioPath]);status.textContent='Не удалось создать премьеру: '+error.message;$('premiereSubmit').disabled=false;return}
    $('premiereForm').reset();status.textContent='Премьера запланирована и появится на главной у всех.';status.classList.add('success');$('premiereSubmit').disabled=false;
    await loadPremieres();toast('Премьера запланирована!');
  }
  setInterval(()=>{
    document.querySelectorAll('[data-release-at]').forEach(node=>{node.textContent=releaseCountdown(node.dataset.releaseAt)});
    if(premieres.some(item=>new Date(item.release_at).getTime()<=Date.now())){loadPremieres();loadTracks();loadNotifications()}
  },30000);

  async function loadAnnouncements(){
    const banner=$('announcementBanner');if(!banner)return;const {data,error}=await client.from('admin_announcements').select('id,title,message,created_at').eq('active',true).order('created_at',{ascending:false}).limit(3);
    if(error){console.warn(error);return}banner.replaceChildren();if(!data?.length){banner.classList.add('hidden');return}
    data.forEach(item=>{const card=document.createElement('article');card.className='announcement-item';const title=document.createElement('b');title.textContent=item.title;const message=document.createElement('p');message.textContent=item.message;card.append(title,message);banner.append(card)});banner.classList.remove('hidden')
  }
  async function loadAdminReports(){
    if(!isOwner())return;const list=$('adminReportsList');list.innerHTML='<p class="empty-note">Загружаем жалобы…</p>';
    const {data,error}=await client.from('user_reports').select('id,reporter_username,target_type,target_id,target_label,reason,status,created_at').order('created_at',{ascending:false}).limit(100);
    if(error){console.error(error);list.innerHTML='<p class="empty-note">Не удалось загрузить жалобы.</p>';return}
    $('reportsCount').textContent=String((data||[]).filter(x=>x.status==='open').length);list.replaceChildren();if(!data?.length){list.innerHTML='<p class="empty-note">Жалоб пока нет.</p>';return}
    data.forEach(report=>{const card=document.createElement('article');card.className='admin-report-card';const heading=document.createElement('b');heading.textContent=report.target_type.toUpperCase()+' · '+report.target_label;const reason=document.createElement('p');reason.textContent=report.reason;const meta=document.createElement('small');meta.textContent='От @'+report.reporter_username+' · '+new Date(report.created_at).toLocaleString('ru-RU')+' · '+report.status;card.append(heading,reason,meta);
      if(report.status==='open'){const actions=document.createElement('div');actions.className='admin-record-actions';[['reviewed','Рассмотрено'],['dismissed','Отклонить']].forEach(([status,label])=>{const btn=document.createElement('button');btn.type='button';btn.className='small-admin-action';btn.textContent=label;btn.addEventListener('click',async()=>{const {error}=await client.from('user_reports').update({status,reviewed_at:new Date().toISOString(),reviewed_by:currentUser.id}).eq('id',report.id);if(error){toast('Не удалось обновить жалобу.');return}await Promise.all([loadAdminReports(),loadAdminStats()])});actions.append(btn)});card.append(actions)}list.append(card)
    })
  }
  async function reportContent(type,id,label){
    if(!currentUser?.id||id===currentUser.id)return;const reason=prompt('Почему ты отправляешь жалобу на «'+label+'»?');if(!reason||reason.trim().length<3)return toast('Укажи причину жалобы (минимум 3 символа).');
    const {error}=await client.from('user_reports').insert({reporter_id:currentUser.id,reporter_username:$('sideUsername').textContent,target_type:type,target_id:String(id),target_label:String(label).slice(0,160),reason:reason.trim().slice(0,500)});
    if(error){console.error(error);toast('Не удалось отправить жалобу.')}else toast('Жалоба отправлена владельцу.')
  }
  async function loadOwnRestriction(){
    if(!currentUser?.id)return;const {data,error}=await client.from('admin_user_restrictions').select('warning_note,blocked_until').eq('user_id',currentUser.id).maybeSingle();
    if(error){console.warn(error);return}const notice=$('accountNotice');const blocked=data?.blocked_until&&new Date(data.blocked_until)>new Date();
    if(data?.warning_note||blocked){notice.textContent=(data.warning_note?'Предупреждение от владельца: '+data.warning_note+' ':'')+(blocked?'Ограничения действуют до '+new Date(data.blocked_until).toLocaleString('ru-RU')+'.':'');notice.classList.remove('hidden')}else notice.classList.add('hidden')
  }
  function showAdminPanel(name){
    if(!isOwner())return;const names=['stats','tracks','users','announcements','reports','support'];names.forEach(key=>{const panel=$( 'admin'+key[0].toUpperCase()+key.slice(1)+'Panel');if(panel)panel.classList.toggle('hidden',key!==name)});
    $('refreshProfileStats').addEventListener('click',loadOwnerProfileStats);
  client.channel('profile-registration-count').on('postgres_changes',{event:'*',schema:'public',table:'user_profiles'},()=>{if(isOwner())loadOwnerProfileStats()}).subscribe();
  document.querySelectorAll('[data-admin-panel]').forEach(btn=>btn.classList.toggle('active',btn.dataset.adminPanel===name));
    if(name==='stats')loadAdminStats();if(name==='tracks')loadAdminTracks();if(name==='users')loadAdminUsers();if(name==='announcements')loadAdminAnnouncements();if(name==='reports')loadAdminReports();if(name==='support')loadAdminSupportRequests()
  }

  function filterTracks(query){const q=(query||'').trim().toLocaleLowerCase('ru');let shown=0;document.querySelectorAll('#searchMoods [data-mood]').forEach(card=>{const match=!q||(card.dataset.mood+' '+card.innerText).toLocaleLowerCase('ru').includes(q);card.classList.toggle('hidden',!match);if(match)shown++});document.querySelectorAll('#searchTracks [data-track-id]').forEach(card=>{const match=card.innerText.toLocaleLowerCase('ru').includes(q);card.classList.toggle('hidden',!match);if(match)shown++});$('searchEmpty').classList.toggle('hidden',shown>0)}


  async function grantUserBadge(event){
    event.preventDefault();
    if(currentUser?.id!==ADMIN_ID){toast('Эта функция доступна только владельцу VAYRONA.');return}
    const username=$('badgeUsername').value.trim().toLowerCase(),color=$('badgeColor').value||null,fake=$('fakeMark').checked,button=$('grantBadgeButton'),message=$('badgeMessage');
    message.textContent='';message.classList.remove('success');
    if(!/^[a-z0-9_]{3,24}$/.test(username)){message.textContent='Введи корректный никнейм пользователя.';return}
    button.disabled=true;button.textContent='Сохраняю…';
    try{
      const {data,error}=await client.from('user_badges').update({badge_color:color,fake_mark:fake,updated_at:new Date().toISOString()}).eq('username_normalized',username).select('username,username_normalized,badge_color,fake_mark').maybeSingle();
      if(error)throw error;
      if(!data){message.textContent='Пользователь с таким никнеймом не найден.';return}
      message.textContent='Метки обновлены для @'+data.username+'.';message.classList.add('success');
      await loadUserBadges();await loadChat();toast('Метки @'+data.username+' обновлены для всех.');
    }catch(error){console.error(error);message.textContent=error?.message||'Не удалось выдать метку.'}
    finally{button.disabled=false;button.textContent='Сохранить отметки'}
  }
  client.channel('vayrona-public-avatars').on('postgres_changes',{event:'*',schema:'public',table:'user_avatars'},async()=>{await loadUserAvatars();await loadChat()}).subscribe();
  client.channel('vayrona-support-requests').on('postgres_changes',{event:'*',schema:'public',table:'support_requests'},async()=>{if(currentUser?.id===ADMIN_ID)await loadAdminSupportRequests();else if(currentUser?.id)await loadMySupportRequests()}).subscribe();
  client.channel('vayrona-public-badges').on('postgres_changes',{event:'*',schema:'public',table:'user_badges'},async()=>{await loadUserBadges();if(currentUser?.id)await loadChat()}).subscribe();

  function formatChatTime(value){return new Date(value).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}
  function renderChatMessage(row){
    const wrap=document.createElement('article');wrap.className='chat-message'+(row.user_id===currentUser?.id?' own':'');wrap.dataset.userId=row.user_id||'';
    const avatar=document.createElement('span');avatar.className='chat-message-avatar';applyAvatar(avatar,row.user_id,row.username||'П');
    const body=document.createElement('div');body.className='chat-message-body';
    const meta=document.createElement('div');meta.className='chat-message-meta';
    const name=document.createElement('b');name.textContent=row.username||'Пользователь';
    const time=document.createElement('time');time.dateTime=row.created_at;time.textContent=formatChatTime(row.created_at);
    const message=document.createElement('p');message.textContent=row.message;
    const marks=document.createElement('span');marks.className='user-marks';fillUserMarks(marks,row.username);
    meta.append(name,marks,time);body.append(meta,message);if(row.user_id!==currentUser?.id){const report=document.createElement('button');report.type='button';report.className='chat-report-user';report.textContent='Пожаловаться';report.addEventListener('click',()=>reportContent('user',row.user_id,row.username));body.append(report)}wrap.append(avatar,body);return wrap
  }
  async function loadChat(){
    if(!currentUser?.id)return;
    const {data,error}=await client.from('chat_messages').select('id,user_id,username,message,created_at').order('created_at',{ascending:false}).limit(100);
    if(error){
      console.error('Chat refresh failed:',error);
      const container=$('chatMessages');
      if(!container.querySelector('.chat-message')){
        const cached=readLocalCache('chat-messages-v1');
        if(Array.isArray(cached)&&cached.length){container.replaceChildren(...cached.map(renderChatMessage));container.scrollTop=container.scrollHeight;toast('Нет связи. Показана последняя сохранённая копия чата.')}
        else{const note=document.createElement('p');note.className='chat-placeholder';note.textContent='Не удалось подключиться к чату. Попробуй обновить позже.';container.replaceChildren(note)}
      }else toast('Не удалось обновить чат. Уже загруженные сообщения оставлены на экране.');
      return;
    }
    const rows=(data||[]).reverse(),container=$('chatMessages');
    writeLocalCache('chat-messages-v1',rows);
    container.replaceChildren();
    if(!rows.length){const empty=document.createElement('p');empty.className='chat-placeholder';empty.textContent='Здесь пока тихо. Напиши первое сообщение!';container.append(empty)}
    else rows.forEach(row=>container.append(renderChatMessage(row)));
    container.scrollTop=container.scrollHeight;
    const latestOwn=[...rows].reverse().find(row=>row.user_id===currentUser.id);
    if(latestOwn){chatCooldownUntil=new Date(latestOwn.created_at).getTime()+30000;updateChatCooldown()}
  }
  function updateChatCooldown(){
    clearTimeout(chatCooldownTimer);
    const remaining=Math.max(0,chatCooldownUntil-Date.now());
    $('chatSend').disabled=remaining>0;
    $('chatStatus').textContent=remaining>0?'Можно отправить через '+Math.ceil(remaining/1000)+' сек.':'Не более 500 символов';
    if(remaining>0)chatCooldownTimer=setTimeout(updateChatCooldown,Math.min(remaining,1000));
  }
  async function sendChatMessage(event){
    event.preventDefault();const message=$('chatInput').value.trim();if(!message)return;
    if(Date.now()<chatCooldownUntil){updateChatCooldown();return}
    if(message.length>500){toast('Максимум 500 символов.');return}
    $('chatSend').disabled=true;
    const {data,error}=await client.from('chat_messages').insert({user_id:currentUser.id,username:$('sideUsername').textContent,message}).select('id').maybeSingle();
    if(error){console.error(error);if(error.message?.includes('30 секунд')){chatCooldownUntil=Date.now()+30000;updateChatCooldown();toast('Подожди 30 секунд между сообщениями.')}else if(error.message?.includes('временно ограничен')){await loadOwnRestriction();$('chatSend').disabled=true;toast('Аккаунт временно заблокирован.')}else{$('chatSend').disabled=false;toast('Не удалось отправить сообщение. '+(error.message||''))}return}
    $('chatInput').value='';
    if(!data){await loadOwnRestriction();$('chatSend').disabled=true;$('chatStatus').textContent='Ссылка запрещена · блокировка на 3 дня';toast('Ссылки запрещены. Аккаунт заблокирован на 3 дня.');return}
    chatCooldownUntil=Date.now()+30000;updateChatCooldown();await loadChat()
  }
  client.channel('vayrona-global-chat').on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_messages'},()=>{if(currentUser?.id)loadChat()}).subscribe();
  function trackCoverUrl(track){return client.storage.from(BUCKET).getPublicUrl(track.cover_path).data.publicUrl}
  function startListenSession(trackId){listenSession={trackId,listenedSeconds:0,listenedRanges:[],counted:false,lastPosition:null}}
  function addListenedRange(session,start,end){let left=Math.max(0,start),right=Math.max(left,end);if(right<=left)return;const ranges=session.listenedRanges;let merged=[],inserted=false;for(const range of ranges){if(range[1]<left){merged.push(range)}else if(right<range[0]){if(!inserted){merged.push([left,right]);inserted=true}merged.push(range)}else{left=Math.min(left,range[0]);right=Math.max(right,range[1])}}if(!inserted)merged.push([left,right]);session.listenedRanges=merged;session.listenedSeconds=merged.reduce((total,range)=>total+range[1]-range[0],0)}
  async function countCompletedListen(session,duration){if(!session||session.counted||!currentUser?.id||!Number.isFinite(duration)||duration<=0||session.listenedSeconds<duration*0.75)return;session.counted=true;const {data:playCount,error}=await client.rpc('record_track_play',{p_track_id:session.trackId,p_listened_seconds:session.listenedSeconds,p_duration_seconds:duration});if(error){session.counted=false;console.warn('Could not record completed listen:',error);return}tracks=tracks.map(item=>item.id===session.trackId?{...item,monthly_play_count:Number(playCount)||0}:item);renderTracks();await loadListeningHistory()}
  function handleListeningProgress(){updateProgress();const session=listenSession;if(!session||session.counted||session.trackId!==currentTrackId||audio.paused||audio.seeking||!Number.isFinite(audio.duration)||audio.duration<=0)return;const position=audio.currentTime;if(session.lastPosition===null){session.lastPosition=position;return}const previous=session.lastPosition,delta=position-previous;session.lastPosition=position;if(delta>0&&delta<=2){addListenedRange(session,previous,position);if(session.listenedSeconds+0.05>=audio.duration*0.75)countCompletedListen(session,audio.duration)}}
  async function playTrack(id,keepQueue=false){if(!keepQueue){playlistQueueMode=false;playlistQueue=[];waveMode=false;waveQueue=[];$('waveButton').classList.remove('active');$('waveButton').setAttribute('aria-pressed','false');$('waveCaption').textContent='Случайные песни из каталога'}const track=tracks.find(item=>item.id===id);if(!track)return;currentTrackId=id;const url=client.storage.from(BUCKET).getPublicUrl(track.audio_path).data.publicUrl;if(audio.src!==url){audio.pause();audio.src=url;audio.load()}else{audio.pause();audio.currentTime=0}startListenSession(id);updateTrackLabels(track);try{await audio.play();$('playerBar').classList.add('is-visible');$('fullPlayer').classList.remove('is-open')}catch(error){toast('Не удалось воспроизвести файл. Возможно, MP3 повреждён или недоступен.');console.error('Audio playback error:',error)}}
  function updateTrackLabels(track){
    const coverUrl=trackCoverUrl(track);
    $('miniTrackTitle').textContent=track.title||'Без названия';
    addArtistBadge($('miniTrackArtist'),track.artist||'VAYRONA');
    $('miniCover').src=coverUrl;
    $('miniCover').alt='Обложка '+(track.title||'трек');
    $('fullCover').src=coverUrl;
    $('fullCover').alt='Обложка '+(track.title||'трек');
    $('fullTitle').textContent=track.title||'Без названия';
    addArtistBadge($('fullArtist'),track.artist||'VAYRONA');
    $('fullPlayer').classList.add('has-track');
  }
  function stepTrack(direction){const list=playlistQueueMode&&playlistQueue.length?playlistQueue:(waveMode&&waveQueue.length?waveQueue:tracks);if(!list.length)return;let index=list.findIndex(item=>item.id===currentTrackId);index=(index+direction+list.length)%list.length;playTrack(list[index].id,true)}
  function startWave(){if(!tracks.length){toast('В каталоге пока нет песен для волны.');return}if(waveMode){waveMode=false;waveQueue=[];$('waveButton').classList.remove('active');$('waveButton').setAttribute('aria-pressed','false');$('waveCaption').textContent='Случайные песни из каталога';toast('Моя волна выключена.');return}
  waveMode=true;waveQueue=[...tracks];for(let i=waveQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[waveQueue[i],waveQueue[j]]=[waveQueue[j],waveQueue[i]]}if(waveQueue.length>1&&waveQueue[0].id===currentTrackId){const j=1+Math.floor(Math.random()*(waveQueue.length-1));[waveQueue[0],waveQueue[j]]=[waveQueue[j],waveQueue[0]]}$('waveButton').classList.add('active');$('waveButton').setAttribute('aria-pressed','true');$('waveCaption').textContent='Случайный микс · без повторов';toast('Моя волна началась — песни из всего каталога');playTrack(waveQueue[0].id,true)}
  function syncPlayState(){document.querySelectorAll('[data-player-toggle]').forEach(button=>{button.classList.toggle('is-playing',!audio.paused);button.setAttribute('aria-label',audio.paused?'Воспроизвести':'Пауза')})}
  function updateProgress(){const duration=Number.isFinite(audio.duration)?audio.duration:0,current=Number.isFinite(audio.currentTime)?audio.currentTime:0,ratio=duration?current/duration*1000:0;['miniSeek','fullSeek'].forEach(id=>$(id).value=String(ratio));['miniCurrentTime','fullCurrentTime'].forEach(id=>$(id).textContent=formatTime(current));['miniDuration','fullDuration'].forEach(id=>$(id).textContent=formatTime(duration))}
  function seekFrom(input){if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=(Number(input.value)/1000)*audio.duration}
  function setVolume(value){audio.volume=Math.max(0,Math.min(1,Number(value)));audio.muted=audio.volume===0;$('volumeSlider').value=String(audio.volume);$('fullVolume').value=String(audio.volume);$('muteButton').classList.toggle('muted',audio.muted);$('muteButton').setAttribute('aria-label',audio.muted?'Включить звук':'Выключить звук')}
  async function publishTrack(event){event.preventDefault();if(currentUser?.id!==ADMIN_ID){toast('Публикация доступна только владельцу VAYRONA.');return}const title=$('trackTitle').value.trim(),cover=$('trackCover').files[0],file=$('trackAudio').files[0],button=$('publishButton'),message=$('publishMessage');message.textContent='';if(!title||!cover||!file){message.textContent='Заполни название и выбери обложку с MP3.';return}if(!/\.mp3$/i.test(file.name)){message.textContent='Выбери именно файл с расширением .mp3.';return}if(file.size>20*1024*1024){message.textContent='MP3 больше 20 МБ. Выбери файл поменьше.';return}if(!/^image\/(jpeg|png|webp)$/.test(cover.type)||cover.size>5*1024*1024){message.textContent='Обложка должна быть JPG, PNG или WebP до 5 МБ.';return}button.disabled=true;button.textContent='Загружаю файлы…';let coverPath=null,audioPath=null;try{const id=crypto.randomUUID();coverPath='covers/'+id+'-'+cover.name.replace(/[^a-zA-Z0-9._-]/g,'_');audioPath='audio/'+id+'.mp3';let result=await client.storage.from(BUCKET).upload(coverPath,cover,{contentType:cover.type,upsert:false});if(result.error)throw result.error;result=await client.storage.from(BUCKET).upload(audioPath,file,{contentType:'audio/mpeg',upsert:false});if(result.error)throw result.error;const {error}=await client.from('music_tracks').insert({title,artist:'VAYRONA',cover_path:coverPath,audio_path:audioPath,published_by:currentUser.id});if(error)throw error;$('publishForm').reset();message.textContent='Песня опубликована и добавлена в общий каталог.';message.classList.add('success');await loadTracks();toast('Песня выпущена для всех пользователей VAYRONA.')}catch(error){console.error(error);if(coverPath)await client.storage.from(BUCKET).remove([coverPath]);if(audioPath)await client.storage.from(BUCKET).remove([audioPath]);message.textContent=error?.message||'Не удалось опубликовать трек.'}finally{button.disabled=false;button.innerHTML='Выпустить песню <span>↗</span>'}}

  async function publishBatchTracks(event){
    event.preventDefault();
    if(currentUser?.id!==ADMIN_ID){toast('Массовая публикация доступна только владельцу.');return}
    const files=Array.from($('batchTrackAudio').files||[]),cover=$('batchTrackCover').files?.[0],artist=$('batchTrackArtist').value.trim(),button=$('batchPublishButton'),status=$('batchPublishMessage');
    status.textContent='';status.classList.remove('success');
    if(!files.length||!cover||!artist){status.textContent='Выбери MP3, общую обложку и укажи исполнителя.';return}
    if(files.length>50){status.textContent='За одну загрузку можно выпустить не больше 50 песен.';return}
    if(artist.length>80){status.textContent='Имя исполнителя — не длиннее 80 символов.';return}
    if(!/^image\/(jpeg|png|webp)$/.test(cover.type)||cover.size>5*1024*1024){status.textContent='Обложка должна быть JPG, PNG или WebP до 5 МБ.';return}
    const invalid=files.find(file=>!/\.mp3$/i.test(file.name)||file.size>20*1024*1024);
    if(invalid){status.textContent='Проверь файл '+invalid.name+': нужен MP3 до 20 МБ.';return}
    button.disabled=true;button.textContent='Публикуем…';
    let published=0,failed=[];
    const coverExt=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[cover.type];
    for(let i=0;i<files.length;i++){
      const file=files[i];
      const rawTitle=file.name.replace(/\.mp3$/i,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();
      const artistLower=artist.toLocaleLowerCase();
      const titleLower=rawTitle.toLocaleLowerCase();
      let cleanTitle=rawTitle;
      if(titleLower.startsWith(artistLower)&&/^[\s\-–—|:.,]/.test(rawTitle.slice(artist.length))){
        cleanTitle=rawTitle.slice(artist.length).replace(/^[\s\-–—|:.,]+/,'').trim();
      }else if(titleLower.endsWith(artistLower)&&/[\s\-–—|:.,]$/.test(rawTitle.slice(0,-artist.length))){
        cleanTitle=rawTitle.slice(0,-artist.length).replace(/[\s\-–—|:.,]+$/,'').trim();
      }
      const title=cleanTitle||rawTitle||'Без названия';
      const id=crypto.randomUUID(),coverPath='covers/'+id+'-batch.'+coverExt,audioPath='audio/'+id+'.mp3';
      status.textContent='Публикация '+(i+1)+' из '+files.length+': '+title;
      try{
        let result=await client.storage.from(BUCKET).upload(coverPath,cover,{contentType:cover.type,upsert:false});
        if(result.error)throw result.error;
        result=await client.storage.from(BUCKET).upload(audioPath,file,{contentType:'audio/mpeg',upsert:false});
        if(result.error)throw result.error;
        const inserted=await client.from('music_tracks').insert({title:title.slice(0,100),artist,cover_path:coverPath,audio_path:audioPath,published_by:currentUser.id});
        if(inserted.error)throw inserted.error;
        published++;
      }catch(error){
        console.error('Batch track publish failed:',file.name,error);
        await client.storage.from(BUCKET).remove([coverPath,audioPath]);
        failed.push(file.name);
      }
    }
    $('batchTrackForm').reset();
    await loadTracks();
    status.textContent='Готово: опубликовано '+published+' из '+files.length+'.'+(failed.length?' Не удалось: '+failed.join(', '):'');
    status.classList.toggle('success',failed.length===0);
    button.disabled=false;button.innerHTML='Выпустить все песни <span>↗</span>';
    toast('Опубликовано песен: '+published+'.');
  }
  document.addEventListener('click',event=>{const favorite=event.target.closest('[data-favorite-id]');if(favorite){event.preventDefault();event.stopPropagation();toggleFavorite(favorite.dataset.favoriteId);return}if(event.target.closest('#waveButton')){startWave();return}const track=event.target.closest('[data-track-id]');if(track&&!event.target.closest('button'))playTrack(track.dataset.trackId);if(event.target.closest('[data-track-play]')&&track)playTrack(track.dataset.trackId);const tab=event.target.closest('[data-tab]');if(tab){event.preventDefault();showPage(tab.dataset.tab);if(tab.dataset.tab==='leaderboard')loadLeaderboard();if(tab.dataset.tab==='notifications')loadNotifications();if(tab.dataset.tab==='suggestions')loadSuggestions();if(tab.dataset.tab==='collection'){loadPlaylist();loadListeningHistory()}if(tab.dataset.tab==='playlist'){loadPlaylist()}if(tab.dataset.tab==='support'){loadMySupportRequests()}}const mood=event.target.closest('[data-mood]');if(mood)toast('Подборка «'+mood.dataset.mood+'» появится вместе с музыкой.');const notice=event.target.closest('[data-toast]');if(notice)toast(notice.dataset.toast);if(event.target.closest('[data-playlist-open]')){showPage('playlist');loadPlaylist();return}if(event.target.closest('[data-playlist-play]')){startPlaylist(false);return}if(event.target.closest('[data-playlist-shuffle]')){startPlaylist(true);return}const removePlaylist=event.target.closest('[data-remove-playlist-track]');if(removePlaylist){event.stopPropagation();removePlaylistTrack(removePlaylist.dataset.removePlaylistTrack);return}if(event.target.closest('[data-notification-id]')){const notice=event.target.closest('[data-notification-id]');openNotification(notice.dataset.notificationId);return}if(event.target.closest('#addCurrentToPlaylist')){addCurrentToPlaylist();return}if(event.target.closest('#renamePlaylistButton')){renamePlaylist();return}if(event.target.closest('#deletePlaylistButton')){deletePlaylist();return}if(event.target.closest('[data-player-prev]'))stepTrack(-1);if(event.target.closest('[data-player-next]'))stepTrack(1);if(event.target.closest('[data-player-toggle]')){if(audio.paused){if(currentTrackId){if(!listenSession)startListenSession(currentTrackId);audio.play().catch(error=>{console.error(error);toast('Не удалось продолжить воспроизведение.')})}else if(tracks[0])playTrack(tracks[0].id)}else audio.pause()}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')$('fullPlayer').classList.remove('is-open')});
  $('openPlayer').addEventListener('click',()=>{$('fullPlayer').classList.add('is-open')});
  $('closePlayer').addEventListener('click',()=>{$('fullPlayer').classList.remove('is-open')});
  $('miniSeek').addEventListener('input',()=>seekFrom($('miniSeek')));$('fullSeek').addEventListener('input',()=>seekFrom($('fullSeek')));
  $('volumeSlider').addEventListener('input',()=>setVolume($('volumeSlider').value));$('fullVolume').addEventListener('input',()=>setVolume($('fullVolume').value));
  $('muteButton').addEventListener('click',()=>{if(audio.muted||audio.volume===0)setVolume(0.7);else{audio.muted=true;$('muteButton').classList.add('muted');$('muteButton').setAttribute('aria-label','Включить звук')}});
  audio.addEventListener('play',()=>{if(listenSession)listenSession.lastPosition=audio.currentTime;$('miniTrackTitle').classList.add('playing');syncPlayState()});audio.addEventListener('pause',()=>{if(listenSession)listenSession.lastPosition=null;$('miniTrackTitle').classList.remove('playing');syncPlayState()});audio.addEventListener('timeupdate',handleListeningProgress);audio.addEventListener('seeking',()=>{if(listenSession)listenSession.lastPosition=null});audio.addEventListener('seeked',()=>{if(listenSession)listenSession.lastPosition=audio.currentTime});audio.addEventListener('durationchange',updateProgress);audio.addEventListener('loadedmetadata',()=>{updateProgress();document.querySelectorAll('.track-card[data-track-id]').forEach(card=>{if(card.dataset.trackId===currentTrackId){const duration=card.querySelector('.track-duration');if(duration)duration.textContent=formatTime(audio.duration)}})});audio.addEventListener('ended',()=>{const activeList=playlistQueueMode&&playlistQueue.length?playlistQueue:(waveMode&&waveQueue.length?waveQueue:tracks);if(activeList.length>1)stepTrack(1);else{audio.currentTime=0;audio.pause();listenSession=null;updateProgress()}});audio.addEventListener('error',()=>{if(audio.src)toast('Ошибка аудиофайла. Проверь, что MP3 полностью загрузился.')});
  $('openPremiereForm').addEventListener('click',()=>{$('premiereForm').classList.toggle('hidden');if(!$('premiereForm').classList.contains('hidden'))$('premiereTitle').focus()});$('premiereForm').addEventListener('submit',publishPremiere);const minRelease=new Date(Date.now()+60000);minRelease.setMinutes(minRelease.getMinutes()-minRelease.getTimezoneOffset());$('premiereDate').min=minRelease.toISOString().slice(0,16);$('notificationsButton').addEventListener('click',()=>{showPage('notifications');loadNotifications()});$('markAllNotificationsRead').addEventListener('click',markAllNotificationsRead);$('createPlaylistForm').addEventListener('submit',createPlaylist);$('supportRequestForm').addEventListener('submit',submitSupportRequest);$('avatarUploadButton').addEventListener('click',uploadProfileAvatar);$('supportButton').addEventListener('click',()=>{showPage('support');loadMySupportRequests()});$('authForm').addEventListener('submit',submitAuth);$('suggestionForm').addEventListener('submit',submitSuggestion);$('openSuggestionsPage').addEventListener('click',()=>{showPage('suggestions');loadSuggestions()});$('switchMode').addEventListener('click',()=>setAuthMode(!isRegister));$('signOut').addEventListener('click',signOut);$('profileButton').addEventListener('click',()=>showPage('profile'));$('topProfileButton').addEventListener('click',()=>showPage('profile'));$('publishForm').addEventListener('submit',publishTrack);$('batchTrackForm').addEventListener('submit',publishBatchTracks);$('openBatchPublishForm').addEventListener('click',()=>{$('batchTrackForm').classList.toggle('hidden');if(!$('batchTrackForm').classList.contains('hidden'))$('batchTrackArtist').focus()});$('openPublishForm').addEventListener('click',()=>{$('publishForm').classList.remove('hidden');$('openPublishForm').classList.add('hidden');$('trackTitle').focus()});$('openBadgeForm').addEventListener('click',()=>{$('badgeForm').classList.toggle('hidden');$('badgeUsername').focus()});$('badgeForm').addEventListener('submit',grantUserBadge);
  document.querySelectorAll('[data-admin-panel]').forEach(button=>button.addEventListener('click',()=>showAdminPanel(button.dataset.adminPanel)));
  $('refreshAdminStats').addEventListener('click',loadAdminStats);$('refreshAdminTracks').addEventListener('click',loadAdminTracks);$('refreshAdminUsers').addEventListener('click',loadAdminUsers);$('refreshAnnouncements').addEventListener('click',loadAdminAnnouncements);$('refreshAdminReports').addEventListener('click',loadAdminReports);$('refreshAdminSupport').addEventListener('click',loadAdminSupportRequests);$('announcementForm').addEventListener('submit',publishAnnouncement);
  $('searchInput').addEventListener('input',()=>filterTracks($('searchInput').value));$('chatForm').addEventListener('submit',sendChatMessage);
  client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'&&!$('appView').classList.contains('hidden')){$('appView').classList.add('hidden');$('authView').classList.remove('hidden');$('sessionRestore')?.classList.add('hidden');currentUser=null}});
  async function restoreSavedSession(){
    const restore=$('sessionRestore');
    $('authView').classList.add('hidden');
    $('appView').classList.add('hidden');
    restore?.classList.remove('hidden');
    try{
      const {data,error}=await Promise.race([client.auth.getSession(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Восстановление сессии заняло слишком много времени')),10000))]);
      if(error)throw error;
      if(data?.session){
        await enterApp(undefined,data.session.user);
      }else{
        restore?.classList.add('hidden');
        $('authView').classList.remove('hidden');
      }
    }catch(error){
      console.error('Session restore error:',error);
      restore?.classList.add('hidden');
      $('authView').classList.remove('hidden');
      showMessage('Не удалось восстановить вход. Проверь интернет и войди ещё раз.');
    }
  }
  restoreSavedSession();
})();