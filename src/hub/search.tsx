import {renderToStaticMarkup,renderToString} from 'react-dom/server'
import {games} from './catalogue'
import {Hub} from './Hub'
import {Instructions as EscapeGuide} from '../games/escape-your-past/guide'
import {Instructions as BluffGuide} from '../games/fake-expert/guide'
import {Instructions as CutGuide} from '../games/perfect-cut/guide'
import {Instructions as MoveGuide} from '../games/one-move/guide'
import {PlayRoomLoader,loaderMessages} from '../loader/PlayRoomLoader'
import {InfoPage} from '../info/content'

const origin='https://playroom.gamingworld.workers.dev'
const home={
  href:'/', name:'PlayRoom',
  title:'PlayRoom Gaming World – Free Browser Games With Friends',
  description:'Free browser games: an imposter word game with friends, a daily 50/50 puzzle, domino chain reactions and ghost arcade runs. No download or sign-up.',
}
type Game=typeof games[number]
// Legal/information pages share the prerender pipeline (title, canonical,
// structured data, boot loader) but are linked from the footer rather than
// listed in the sitemap, which stays scoped to the playable catalogue.
const infoPages=[
  {href:'/privacy-policy/',name:'Privacy Policy',title:'Privacy Policy – PlayRoom Gaming World',
    description:'How PlayRoom Gaming World handles local game storage, multiplayer rooms, analytics and Google AdSense advertising cookies, and how to manage your choices.'},
  {href:'/terms/',name:'Terms & Conditions',title:'Terms & Conditions – PlayRoom Gaming World',
    description:'The terms for playing PlayRoom Gaming World games: private rooms, player conduct, virtual scores, advertising, availability and liability.'},
  {href:'/about/',name:'About Us',title:'About Us – PlayRoom Gaming World',
    description:'PlayRoom Gaming World is a free collection of browser games: an imposter word game with friends plus daily puzzles, domino chain reactions and a ghost arcade run.'},
  {href:'/contact/',name:'Contact Us',title:'Contact Us – PlayRoom Gaming World',
    description:'Contact PlayRoom Gaming World on WhatsApp for general questions, Fake Expert feedback, bug reports and privacy requests. No account or sign-up needed.'},
]
type Page=Game | typeof home | typeof infoPages[number]
const pages:Page[]=[home,...games,...infoPages]
// Import only the rules here. The browser still loads each engine on its own page.
const guides:Record<string,()=>JSX.Element>={
  '/games/escape-your-past/':EscapeGuide,
  '/games/fake-expert/':BluffGuide,
  '/games/perfect-cut/':CutGuide,
  '/games/one-move/':MoveGuide,
}
const url=(page:Page)=>origin+page.href
const image=(page:Page)=>origin+'/share/'+('art' in page ? page.art.slice(1,-4) : 'playroom')+'.png'

function structuredData(page:Page) {
  const website={'@type':'WebSite','@id':origin+'/#website',name:home.name,alternateName:'PlayRoom Gaming World',url:url(home),inLanguage:'en'}
  const common={name:page.name,description:page.description,url:url(page),image:image(page),inLanguage:'en'}
  if(!('art' in page) && page!==home) {
    return {'@context':'https://schema.org','@graph':[website,{
      '@type':'WebPage',...common,isPartOf:{'@id':website['@id']},
    },{
      '@type':'BreadcrumbList',itemListElement:[home,page].map((item,i)=>({
        '@type':'ListItem',position:i+1,name:item.name,item:url(item),
      })),
    }]}
  }
  if(!('art' in page)) {
    return {'@context':'https://schema.org','@graph':[website,{
      '@type':'CollectionPage',...common,isPartOf:{'@id':website['@id']},
      mainEntity:{'@type':'ItemList',numberOfItems:games.length,
        itemListElement:games.map((game,i)=>({
          '@type':'ListItem',position:i+1,name:game.name,url:url(game),
        })),
      },
    }]}
  }
  const party=page.type==='Party'
  return {'@context':'https://schema.org','@graph':[
    {'@type':'VideoGame',...common,genre:page.type,gamePlatform:'Web browser',isAccessibleForFree:true,
      playMode:'https://schema.org/'+(party?'MultiPlayer':'SinglePlayer'),
      numberOfPlayers:{'@type':'QuantitativeValue',...(party?{minValue:4,maxValue:8}:{value:1})},
    },
    {'@type':'BreadcrumbList',itemListElement:[home,page].map((item,i)=>({
      '@type':'ListItem',position:i+1,name:item.name,item:url(item),
    }))},
  ]}
}

function PageHead({page,noindex,verification}:{page:Page;noindex:boolean;verification?:string}) {
  const alt='art' in page ? page.name+' on PlayRoom' : 'Free online games on PlayRoom'
  const json=JSON.stringify(structuredData(page)).replace(/</g,'\\u003c')
  return <>
    <title>{page.title}</title>
    <meta name="description" content={page.description}/>
    <meta name="robots" content={noindex?'noindex, follow':'index, follow, max-image-preview:large'}/>
    <link rel="canonical" href={url(page)}/>
    <link rel="icon" type="image/png" sizes="64x64" href="/playroom-icon.png"/>
    <link rel="apple-touch-icon" sizes="180x180" href="/playroom-touch.png"/>
    {'art' in page && <style>{`
      .game-intro {position:fixed;inset:0;overflow:auto;background:#fff9ec;color:#211c2b;padding:4vh 18px;font:16px/1.5 system-ui,sans-serif;text-align:left}
      .game-intro article {max-width:640px;margin:auto}
      .game-intro :is(h1,h2,h3,p,a,small,b) {all:revert;color:inherit}
      .game-intro li {margin-bottom:.65em}
      .game-intro .pickups small {display:block}
    `}</style>}
    {page===home && !noindex && verification && <meta name="google-site-verification" content={verification}/>}
    <meta property="og:type" content="website"/>
    <meta property="og:site_name" content="PlayRoom"/>
    <meta property="og:url" content={url(page)}/>
    <meta property="og:title" content={page.title}/>
    <meta property="og:description" content={page.description}/>
    <meta property="og:image" content={image(page)}/>
    <meta property="og:image:width" content="1200"/>
    <meta property="og:image:height" content="630"/>
    <meta property="og:image:alt" content={alt}/>
    <meta name="twitter:card" content="summary_large_image"/>
    <meta name="twitter:title" content={page.title}/>
    <meta name="twitter:description" content={page.description}/>
    <meta name="twitter:image" content={image(page)}/>
    <meta name="twitter:image:alt" content={alt}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:json}}/>
  </>
}

// This card is replaced when the game mounts. It also works if scripts fail to load.
function GameIntro({game}:{game:Game}) {
  const Instructions=guides[game.href]
  return <div className="game-intro"><article>
    <a href="/">PlayRoom · All games</a>
    <h1>{game.name}</h1>
    <p>{game.description}</p>
    <noscript>Enable JavaScript to play this game.</noscript>
    <h2>How to play</h2>
    {Instructions ? <Instructions/> : <p>{game.instructions}</p>}
  </article></div>
}

export function renderPage(html:string,path:string,noindex:boolean,verification?:string) {
  const page=pages.find(entry=>entry.href===path)
  if(!page) throw new Error('Missing PlayRoom catalogue entry for '+path)
  const head=renderToStaticMarkup(<PageHead page={page} noindex={noindex} verification={verification}/>)
  const body='art' in page ? renderToStaticMarkup(<GameIntro game={page}/>)
    : page===home ? renderToString(<Hub/>) : renderToStaticMarkup(<InfoPage path={page.href}/>)
  // Static boot splash outside #root: visible while the entry bundle loads,
  // removed by the entry once its game is ready. The hub copy stays hidden
  // unless loading is slow, so prerendered content is never covered on a
  // fast load. Without JavaScript the noscript rule hides it, leaving the
  // prerendered intro/hub usable exactly as before.
  const loader=renderToStaticMarkup(<PlayRoomLoader boot delayed={page===home}
    messages={loaderMessages[path] ?? loaderMessages['/']}/>)
    +'<noscript><style>.playroom-loader{display:none!important}</style></noscript>'
  return html.replace('<!--page-head-->',()=>head).replace('<!--page-body-->',()=>body)
    .replace('<!--page-loader-->',()=>loader)
}

// Only public catalogue paths belong here. Never include room codes, scores or seeds.
// Legal/info pages are discoverable through the footer links on every page.
export const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n'+
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  [home,...games].map(page=>'  <url><loc>'+url(page)+'</loc></url>').join('\n')+'\n</urlset>\n'
export const robots='User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: '+origin+'/sitemap.xml\n'
