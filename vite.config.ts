import {readFileSync} from 'node:fs'
import {defineConfig, type Plugin} from 'vite'
import {games} from './src/hub/catalogue'
import {renderPage,robots,sitemap} from './src/hub/search'

const verificationFile='google9a0ef45dcfb4f0a1.html'

function playRoomPages(standalone:boolean):Plugin {
  const noindex=standalone || process.env.GITHUB_REF_NAME==='develop'
  return {
    name:'playroom-pages',
    transformIndexHtml(html,ctx) {
      const path=standalone ? '/games/fake-expert/' : ctx.path.replace(/index\.html$/,'')
      return {
        html:renderPage(html,path,noindex,process.env.GOOGLE_SITE_VERIFICATION),
        tags:[
          {
            // Google Consent Mode v2 defaults must run before GTM/AdSense.
            // Denied unless a stored choice grants analytics/ads storage.
            tag:'script',injectTo:'head-prepend',
            children:`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}try{var c=JSON.parse(localStorage.getItem('playroom-consent-v1')||'null')}catch(e){c=null}gtag('consent','default',{ad_storage:c&&c.ads?'granted':'denied',analytics_storage:c&&c.analytics?'granted':'denied',ad_user_data:c&&c.ads?'granted':'denied',ad_personalization:c&&c.ads?'granted':'denied',wait_for_update:500});`,
          },
          {
            tag:'script',injectTo:'head-prepend',
            attrs:{async:true,src:'https://www.googletagmanager.com/gtm.js?id=GTM-NJ894ZQ5'},
          },
          {
            tag:'script',injectTo:'head-prepend',
            children:`window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());`,
          },
          {
            tag:'script',injectTo:'body',
            attrs:{
              type:'module',
              src:'https://static.cloudflareinsights.com/beacon.min.js',
              'data-cf-beacon':JSON.stringify({token:'90e134e7b53e4efb8ed909e2bc972cc4'}),
            },
          },
        ],
      }
    },
    generateBundle() {
      if(standalone) return
      this.emitFile({type:'asset',fileName:'robots.txt',source:robots})
      this.emitFile({type:'asset',fileName:'sitemap.xml',source:sitemap})
      this.emitFile({type:'asset',fileName:verificationFile,source:readFileSync(verificationFile)})
      // Internally rewrite Google's exact URL before Cloudflare redirects .html to the clean URL.
      this.emitFile({type:'asset',fileName:'_redirects',source:`/${verificationFile} /${verificationFile.replace(/\.html$/,'')} 200\n`})
    },
  }
}

export default defineConfig(({mode}) => {
  const standalone=mode==='standalone'
  return {
    plugins:[playRoomPages(standalone)],
    ...(standalone ? {
      root:'games/fake-expert',
      publicDir:'../../public',
      build:{outDir:'../../dist-legacy',emptyOutDir:true},
    } : {
      build:{
        rollupOptions:{
          input:['index.html',...games.map(game=>game.href.slice(1)+'index.html'),
            'privacy-policy/index.html','terms/index.html','about/index.html','contact/index.html'],
        },
      },
    }),
  }
})
