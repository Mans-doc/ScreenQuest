const team=process.env.APPLE_TEAM_ID;
const preview=process.env.EAS_BUILD!=='true'&&(process.env.SCREENQUEST_PREVIEW==='1'||process.argv.includes('--go'));
module.exports=({config})=>preview?{
  ...config,
  extra:{...config.extra,screenquestPreview:true},
}:{
  ...config,
  ios:{...config.ios,bundleIdentifier:'com.screenquest.app',...(team?{appleTeamId:team}:{}),entitlements:{'com.apple.developer.family-controls':true,'com.apple.security.application-groups':['group.com.screenquest.app']}},
  plugins:[...(config.plugins??[]),['expo-app-blocker',{
    ios:{appGroup:'group.com.screenquest.app',shield:{title:'Время для задания',subtitle:'Игры и соцсети откроются после выполнения задания в ScreenQuest.',primaryButtonLabel:'Перейти к заданиям',secondaryButtonLabel:'Закрыть',primaryButtonColor:'#2563EB',backgroundColor:'#EFF6FF'}},
    android:{scheme:'screenquest',overlayTitle:'Время для задания',overlayText:'Открой ScreenQuest и выполни задание родителя.',overlayBackgroundColor:'#EFF6FF'}
  }]],
};
