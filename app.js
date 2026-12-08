(() => {
  const SUPABASE_URL = 'https://prymfqmgptdmzbqwxhov.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_UX4shpvjQ2sJ9XdQZ-uNzQ_xkiCRO7C';
  const REGISTER_URL = SUPABASE_URL + '/functions/v1/username-register';
  const LOGIN_DOMAIN = 'login.vayrona.invalid';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  const $ = id => document.getElementById(id);
  let isRegister = true, toastTimer;

  const tracks={
    'youtube-first':{title:'Трек с YouTube',video:'XZhS8rSdcoI'},
    '8milya':{title:'8 миля',video:'N9ZjkSrsZRA'},
    dyrki:{title:'дырки в штанах',video:'3KVuiRBk5RI'},
    'ty-che-obidelas':{title:'ты че обиделась',video:'GaGOwFAlwkU'},
    dinastiya:{title:'ДИНАСТИЯ',video:'J7NFL-eOxiQ'}
  };
  const trackOrder=Object.keys(tracks);
  let currentTrackId=null;
  function playTrack(id){
    const track=tracks[id];if(!track)return;
    currentTrackId=id;
    $('nowPlayingTitle').textContent=track.title+' — madk1d';
    $('miniTrackTitle').textContent=track.title;
    $('miniTrackArtist').textContent='madk1d';
    $('youtubeFrame').src='https://www.youtube-nocookie.com/embed/'+track.video+'?autoplay=1&rel=0';
    $('musicModal').classList.remove('hidden');
    document.body.classList.add('player-open');
  }
  function stepTrack(direction){
    if(!currentTrackId){playTrack(trackOrder[0]);return}
    const next=(trackOrder.indexOf(currentTrackId)+direction+trackOrder.length)%trackOrder.length;
    playTrack(trackOrder[next]);
  }
  function closePlayer(){
    $('youtubeFrame').src='about:blank';
    $('musicModal').classList.add('hidden');
    document.body.classList.remove('player-open');
  }
  function showMessage(message,success=false){$('authMessage').textContent=message;$('authMessage').classList.toggle('success',success)}
  function toast(message){const node=$('toast');node.textContent=message;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2600)}
  function setLoading(loading){$('authSubmit').disabled=loading;$('authSubmit').innerHTML=loading?'Подожди...':(isRegister?'Создать аккаунт <span>↗</span>':'Войти <span>↗</span>')}
  function setAuthMode(register){isRegister=register;$('authTitle').innerHTML=register?'Твоя музыка<br><span>начинается здесь.</span>':'С возвращением<br><span>в VAYRONA.</span>';$('authDescription').textContent=register?'Создай аккаунт VAYRONA за пару секунд.':'Войди, чтобы продолжить свою музыкальную историю.';$('authSubmit').innerHTML=register?'Создать аккаунт <span>↗</span>':'Войти <span>↗</span>';$('switchText').textContent=register?'Уже есть аккаунт?':'Впервые здесь?';$('switchMode').textContent=register?'Войти':'Создать аккаунт';$('password').autocomplete=register?'new-password':'current-password';showMessage('')}
  const validUsername=value=>/^[A-Za-z0-9_]{3,24}$/.test(value);
  const internalEmail=username=>username.toLowerCase()+'@'+LOGIN_DOMAIN;
  async function register(username,password){const response=await fetch(REGISTER_URL,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_KEY},body:JSON.stringify({username,password})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||data.message||'Не удалось создать аккаунт. Попробуй ещё раз.')}
  async function submitAuth(event){event.preventDefault();const username=$('username').value.trim(),password=$('password').value;if(!validUsername(username))return showMessage('Имя: 3–24 символа, только A–Z, 0–9 и _.');if(password.length<8||password.length>128)return showMessage('Пароль должен содержать от 8 до 128 символов.');setLoading(true);showMessage('');try{if(isRegister)await register(username,password);const {error}=await client.auth.signInWithPassword({email:internalEmail(username),password});if(error)throw error;await enterApp(username)}catch(error){const msg=error?.message||'Что-то пошло не так.';showMessage(msg.toLowerCase().includes('already')||msg.toLowerCase().includes('duplicate')?'Это имя уже занято. Придумай другое.':msg)}finally{setLoading(false)}}
  function setUsername(name){const username=name||'Пользователь';$('sideUsername').textContent=username;$('topUsername').textContent=username;$('profileUsername').textContent=username;['sideAvatar','topAvatar','profileAvatar'].forEach(id=>$(id).textContent=username.slice(0,1).toUpperCase())}
  async function enterApp(fallbackName){const {data}=await client.auth.getUser();setUsername(data?.user?.user_metadata?.username||fallbackName||'Пользователь');$('authView').classList.add('hidden');$('appView').classList.remove('hidden');showPage('home')}
  function showPage(page){['home','search','collection','profile'].forEach(name=>$(name+'Page').classList.toggle('hidden',name!==page));document.querySelectorAll('.nav-link[data-tab],.mobile-link[data-tab]').forEach(button=>button.classList.toggle('active',button.dataset.tab===page));const labels={home:'ГЛАВНАЯ',search:'ПОИСК',collection:'МОЯ КОЛЛЕКЦИЯ',profile:'ПРОФИЛЬ'};$('crumbPage').textContent=labels[page]||'VAYRONA';window.scrollTo({top:0,behavior:'smooth'})}
  async function signOut(){await client.auth.signOut();$('appView').classList.add('hidden');$('authView').classList.remove('hidden');$('password').value='';showMessage('Ты вышел из аккаунта.',true)}
  document.addEventListener('click',event=>{const track=event.target.closest('[data-track]');if(track)playTrack(track.dataset.track);if(event.target.closest('[data-close-player]'))closePlayer();if(event.target.closest('[data-player-prev]'))stepTrack(-1);if(event.target.closest('[data-player-next]'))stepTrack(1);if(event.target.closest('[data-player-toggle]')){if(currentTrackId)playTrack(currentTrackId);else playTrack(trackOrder[0]);}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closePlayer()});
  $('authForm').addEventListener('submit',submitAuth);$('switchMode').addEventListener('click',()=>setAuthMode(!isRegister));$('signOut').addEventListener('click',signOut);$('profileButton').addEventListener('click',()=>showPage('profile'));$('topProfileButton').addEventListener('click',()=>showPage('profile'));
  document.addEventListener('click',event=>{const tab=event.target.closest('[data-tab]');if(tab){event.preventDefault();showPage(tab.dataset.tab)}const mood=event.target.closest('[data-mood]');if(mood)toast('Подборка «'+mood.dataset.mood+'» появится вместе с музыкой.');const notice=event.target.closest('[data-toast]');if(notice)toast(notice.dataset.toast)});
  $('searchInput').addEventListener('input',()=>{const query=$('searchInput').value.trim().toLocaleLowerCase('ru');let shown=0;document.querySelectorAll('#searchMoods [data-mood]').forEach(card=>{const match=(card.dataset.mood+' '+card.innerText).toLocaleLowerCase('ru').includes(query);card.classList.toggle('hidden',!match);if(match)shown++});document.querySelectorAll('#madkidTracks [data-track]').forEach(card=>{const match=card.innerText.toLocaleLowerCase('ru').includes(query)||'madkid'.includes(query);card.classList.toggle('hidden',!match);if(match)shown++});$('searchEmpty').classList.toggle('hidden',shown>0)});
  client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'&&!$('appView').classList.contains('hidden')){$('appView').classList.add('hidden');$('authView').classList.remove('hidden')}});
  client.auth.getSession().then(({data,error})=>{if(!error&&data.session)enterApp()});
})();