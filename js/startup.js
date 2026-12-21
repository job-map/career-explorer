window.addEventListener('error',function(event){
 if(event.target && event.target.tagName==='IMG')return;
 if(!window.CAREER_APP_READY){var el=document.getElementById('startupError');if(el)el.classList.remove('hidden');}
});
