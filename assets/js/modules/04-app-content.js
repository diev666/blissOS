      function renderDopeSkateMarkup(){
        return CONTENT['dope-skate']();
      }

      const APPS = [
        { id:'trash', titleKey:'app.trash', icon:'trash', iconFile:getTrashIconFile, showInStart:false },
        { id:'seeker', titleKey:'app.seeker', icon:'folder', iconFile:'./assets/themes/bliss98/icons/seeker.png' },
        { id:'poetry', titleKey:'app.poetry', icon:'file', iconFile:'./assets/themes/bliss98/icons/poetry.png' },
        { id:'clothes', titleKey:'app.clothes', icon:'folder', iconFile:'./assets/themes/bliss98/icons/clothes.png' },
        { id:'music', titleKey:'app.music', icon:'music', iconFile:'./assets/shared/icons/music.png' },
        { id:'mediaplayer', titleKey:'app.mediaplayer', icon:'music', iconFile:'./assets/themes/bliss98/icons/bliss-mediaplayer.png' },
        { id:'art', titleKey:'app.art', icon:'art', iconFile:'./assets/themes/bliss98/icons/art.png' },
        { id:'games', titleKey:'app.games', icon:'game', iconFile:'./assets/shared/icons/games.png', windowControls:'transparent', windowShellCapability:'skeuomorphic' },
        { id:'dope-skate', titleKey:'games.dopeSkate', icon:'game', iconFile:()=>getRegisteredGameIconFile('dope-skate'), category:'game', game:{ icons:{ default:'./assets/shared/icons/dope-skate.png' }, runtime:{ type:'custom', renderer:'dope-skate', windowShell:true, renderMarkup:renderDopeSkateMarkup, mount:mountDopeSkateRuntime, capabilities:{ pause:true, audio:true, fullscreen:true, mobileControls:true }, toolbarActions:['audio','fullscreen',{ id:'menu', labelKey:'skate.action.menu' }], minWidth:1360, minHeight:820, mobileMinWidth:280, mobileMinHeight:280, mobileFullscreen:true, mobileDock:'dope-skate', fitOnOpen:true } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'snake', titleKey:'games.snake', icon:'game', iconFile:()=>getRegisteredGameIconFile('snake'), category:'game', game:{ icons:{ default:'./assets/shared/icons/snake.png', blissos:'./assets/shared/icons/snake.png' }, runtime:{ type:'custom', renderer:'snake', windowShell:true, renderMarkup:renderSnakeMarkup, mount:mountSnakeRuntime, capabilities:{ pause:true, mobileControls:true, fullscreen:true }, minWidth:500, minHeight:620, mobileMinWidth:280, mobileMinHeight:280, mobileFullscreen:true, mobileDock:'snake', fitOnOpen:true } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'minesweeper', titleKey:'games.minesweeper', icon:'game', iconFile:()=>getRegisteredGameIconFile('minesweeper'), category:'game', game:{ icons:{ default:'./assets/shared/icons/minesweeper.png', blissos:'./assets/shared/icons/minesweeper.png', blissaqua:'./assets/themes/aqua/icons/minesaqua.png' }, runtime:{ type:'custom', renderer:'minesweeper', windowShell:true, renderMarkup:renderMinesweeperMarkup, mount:mountMinesweeperRuntime, minWidth:930, minHeight:780, mobileMinWidth:300, mobileMinHeight:340, mobileFullscreen:true, fitOnOpen:true } }, showOnDesktop:false, showInStart:false, launchpad:false },
        // Keep DOOM on its native controls; the Emscripten loop is also used by Asyncify internally.
        { id:'doom', titleKey:'games.doom', icon:'game', iconFile:()=>getRegisteredGameIconFile('doom'), category:'game', game:{ icons:{ default:'./assets/games/doom/doom.png' }, credits:{ descriptionKey:'games.credits.doom', sourceUrl:'https://github.com/Saketh-Chandra/doom-wasm-pwa', sourceLabel:'doom-wasm-pwa on GitHub', extraLinks:[{ url:'https://freedoom.github.io/', label:'Freedoom' }] }, runtime:{ type:'iframe', renderer:'iframe', windowShell:true, aspectRatio:4/3, renderMarkup:renderIframeGameMarkup, mount:mountIframeGameRuntime, url:'./assets/games/doom/player/index.html', shellClass:'doom-shell', frameClass:'doom-player-frame', title:'DOOM powered by Freedoom', minWidth:960, minHeight:680, mobileMinWidth:320, mobileMinHeight:420, creditsKey:'games.doom.credits', touchControlsKey:'games.doom.touchControls', allow:'autoplay; fullscreen; gamepad', readyTimeoutMs:45000, capabilities:{ fullscreen:true, audio:true, touchControls:true, mobileControls:true, credits:true }, communication:{ targetOrigin:'frame-origin', directAccess:true, volumeMethod:'setBlissGameVolume', flushBeforeDestroy:true, flushMethod:'flushBlissGameSaves', focusWindow:true, releasePointerLock:true, messageTypes:{ handshake:'bliss-game-runtime-handshake', ready:'bliss-game-runtime-ready', state:'bliss-game-runtime-state', started:'bliss-game-started', error:'bliss-game-runtime-error', focus:'bliss-game-iframe-focus', releasePointerLock:'bliss-game-release-pointer-lock', touchControls:'bliss-doom-touch-controls', audio:'bliss-game-audio' } } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'vice-city', titleKey:'games.viceCity', icon:'game', iconFile:()=>getRegisteredGameIconFile('vice-city'), category:'game', game:{ icons:{ default:'./assets/games/vc/vc.png' }, credits:{ descriptionKey:'games.credits.viceCity', sourceUrl:'https://cinevo.us/playables/vice-city', sourceLabel:'Cinevo' }, runtime:{ type:'iframe', renderer:'iframe', windowShell:true, renderMarkup:renderIframeGameMarkup, mount:mountIframeGameRuntime, readiness:'document-load', url:'https://vc.cinevo.us/vice-city/index.html', shellClass:'doom-shell vice-city-shell', frameClass:'doom-player-frame', title:'GTA Vice City hosted by Cinevo', minWidth:960, minHeight:680, mobileMinWidth:320, mobileMinHeight:420, creditsKey:'games.viceCity.credits', readyTimeoutMs:45000, capabilities:{ fullscreen:true, credits:true }, allow:'autoplay; fullscreen; gamepad' } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'nz-portable', titleKey:'games.nzPortable', icon:'game', iconFile:()=>getRegisteredGameIconFile('nz-portable'), category:'game', game:{ icons:{ default:'./assets/games/nzp.png' }, credits:{ descriptionKey:'games.credits.nzPortable', sourceUrl:'https://nzp.gay/', sourceLabel:'NZ Portable' }, runtime:{ type:'iframe', renderer:'iframe', windowShell:true, renderMarkup:renderIframeGameMarkup, mount:mountIframeGameRuntime, readiness:'document-load', url:'https://nzp.gay/', shellClass:'doom-shell nz-portable-shell', frameClass:'doom-player-frame', title:'NZ Portable', minWidth:960, minHeight:680, mobileMinWidth:320, mobileMinHeight:420, creditsKey:'games.nzPortable.credits', readyTimeoutMs:45000, capabilities:{ fullscreen:true, credits:true }, allow:'autoplay; fullscreen; gamepad' } }, showOnDesktop:false, showInStart:false, launchpad:false },
        {
          id:'skifree', titleKey:'games.skifree', icon:'game',
          iconFile:()=>getRegisteredGameIconFile('skifree'), category:'game',
          game:{
            genre:'Sports', year:1991, creator:'Chris Pirih', remake:'Ary Ribeiro',
            icons:{ default:'./assets/games/skifree/skifree-icon.png' },
            credits:{ descriptionKey:'games.credits.skifree', sourceUrl:'https://github.com/aryribeiro/skifree', sourceLabel:'SkiFree Web · Ary Ribeiro' },
            runtime:{
              type:'iframe', renderer:'iframe', windowShell:true,
              renderMarkup:renderIframeGameMarkup, mount:mountSkiFreeRuntime,
              url:'./assets/games/skifree/index.html', title:'SkiFree', allow:'fullscreen',
              minWidth:640, minHeight:500, mobileMinWidth:320, mobileMinHeight:340,
              capabilities:{ fullscreen:true, pause:true, credits:true },
              toolbarActions:['fullscreen',{ id:'togglePause', labelKey:'games.skifree.pause' },
                { id:'restart', labelKey:'games.skifree.restart' },'credits'],
              communication:{
                targetOrigin:'frame-origin', directAccess:true, nativeAutoPauseMethod:'blissSkiFreePause',
                messageTypes:{ state:'bliss-skifree-state', handshake:'bliss-skifree-handshake' }
              }
            }
          }, showOnDesktop:false, showInStart:false, launchpad:false
        },
        { id:'sewer-skater', titleKey:'games.sewerSkater', icon:'game', iconFile:()=>getRegisteredGameIconFile('sewer-skater'), category:'game', game:{ icons:{ default:'./assets/games/flashgames/sewer-skater/skatesewer.png' }, runtime:{ type:'flash', renderer:'ruffle', windowShell:true, renderMarkup:renderRuffleGameMarkup, mount:mountRuffleGameRuntime, asset:'./assets/games/flashgames/sewer-skater/sewer-skater.swf', nativeWidth:450, nativeHeight:350, aspectRatio:9/7, minWidth:640, minHeight:480, mobileMinWidth:320, mobileMinHeight:240, readyTimeoutMs:45000, capabilities:{ audio:true, fullscreen:true } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'antbuster', titleKey:'games.antbuster', icon:'game', iconFile:()=>getRegisteredGameIconFile('antbuster'), category:'game', game:{ icons:{ default:'./assets/games/flashgames/antbuster/Antbuster.png' }, runtime:{ type:'flash', renderer:'ruffle', windowShell:true, renderMarkup:renderRuffleGameMarkup, mount:mountRuffleGameRuntime, asset:'./assets/games/flashgames/antbuster/content/localflash/antbuster-522817f.swf', nativeWidth:500, nativeHeight:500, aspectRatio:1, minWidth:640, minHeight:480, mobileMinWidth:320, mobileMinHeight:240, readyTimeoutMs:45000, capabilities:{ audio:true, fullscreen:true } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'bowman-2', titleKey:'games.bowman2', icon:'game', iconFile:()=>getRegisteredGameIconFile('bowman-2'), category:'game', game:{ icons:{ default:'./assets/games/flashgames/bowman-2/Bowman 2.png' }, runtime:{ type:'flash', renderer:'ruffle', windowShell:true, renderMarkup:renderRuffleGameMarkup, mount:mountRuffleGameRuntime, asset:'./assets/games/flashgames/bowman-2/content/localflash/bowman2.swf', nativeWidth:400, nativeHeight:300, aspectRatio:4/3, minWidth:640, minHeight:480, mobileMinWidth:320, mobileMinHeight:240, readyTimeoutMs:45000, capabilities:{ audio:true, fullscreen:true } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'alien-hominid', titleKey:'games.alienHominid', icon:'game', iconFile:()=>getRegisteredGameIconFile('alien-hominid'), category:'game', game:{ icons:{ default:'./assets/games/flashgames/alien-hominid/Alien Hominid.png' }, runtime:{ type:'flash', renderer:'ruffle', windowShell:true, renderMarkup:renderRuffleGameMarkup, mount:mountRuffleGameRuntime, asset:'./assets/games/flashgames/alien-hominid/content/uploads.ungrounded.net/59000/59593_alien_booya202c.swf', nativeWidth:550, nativeHeight:400, aspectRatio:1.375, minWidth:640, minHeight:480, mobileMinWidth:320, mobileMinHeight:240, readyTimeoutMs:45000, capabilities:{ audio:true, fullscreen:true } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'happy-wheels-demo', titleKey:'games.happyWheelsDemo', icon:'game', iconFile:()=>getRegisteredGameIconFile('happy-wheels-demo'), category:'game', game:{ icons:{ default:'./assets/games/flashgames/happy-wheels-demo/Happy Wheels Demo.png' }, runtime:{ type:'flash', renderer:'ruffle', windowShell:true, renderMarkup:renderRuffleGameMarkup, mount:mountRuffleGameRuntime, asset:'./assets/games/flashgames/happy-wheels-demo/content/uploads.ungrounded.net/547000/547504_hw_demo.swf', nativeWidth:900, nativeHeight:500, aspectRatio:1.8, minWidth:640, minHeight:480, mobileMinWidth:320, mobileMinHeight:240, readyTimeoutMs:45000, capabilities:{ audio:true, fullscreen:true } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'line-rider-beta-2', titleKey:'games.lineRiderBeta2', icon:'game', iconFile:()=>getRegisteredGameIconFile('line-rider-beta-2'), category:'game', game:{ icons:{ default:'./assets/games/flashgames/line-rider-beta-2/Line Rider Beta 2.png' }, runtime:{ type:'flash', renderer:'ruffle', windowShell:true, renderMarkup:renderRuffleGameMarkup, mount:mountRuffleGameRuntime, asset:'./assets/games/flashgames/line-rider-beta-2/content/www.andkon.com/arcade/racing/lineriderbeta2/lineriderbeta2.swf', nativeWidth:800, nativeHeight:600, aspectRatio:4/3, minWidth:640, minHeight:480, mobileMinWidth:320, mobileMinHeight:240, readyTimeoutMs:45000, capabilities:{ audio:true, fullscreen:true } } }, showOnDesktop:false, showInStart:false, launchpad:false },
        { id:'videos', titleKey:'app.videos', icon:'video', iconFile:'./assets/themes/bliss98/icons/videos.png' },
        { id:'about', titleKey:'app.about', icon:'info', iconFile:'./assets/themes/bliss98/icons/about.png' },
        { id:'ical', titleKey:'app.ical', icon:'ical', windowControls:'transparent', windowShellCapability:'skeuomorphic', iconFile:()=>{
          const osTheme = getCurrentOsThemeChoice();
          if(osTheme === 'blissaqua') return './assets/apps/ical/icons/ical-icon.png';
          return osTheme === 'blissos' ? './assets/themes/blissos/icons/ical.png' : './assets/themes/bliss98/icons/ical.png';
        } },
        { id:'contact', titleKey:'app.contact', icon:'mail', iconFile:'./assets/themes/bliss98/icons/contact.png', windowControls:'transparent', windowShellCapability:'skeuomorphic' },
        { id:'diev', titleKey:'app.diev', icon:'user', iconFile:'./assets/themes/bliss98/icons/diev.png' },
        { id:'settings', titleKey:'app.settings', icon:'settings', iconFile:'./assets/themes/bliss98/icons/settings.png' },
      ];

      const MUSIC_LINKS = [
        {
          id: 'spotify',
          label: 'Spotify',
          url: 'https://open.spotify.com/artist/6bjnHKF2yjUlKyYD15cNGq',
          icon: './assets/shared/icons/spotify.png'
        },
        {
          id: 'youtubemusic',
          label: 'YouTube Music',
          url: 'https://music.youtube.com/channel/UCSjAU7hceaYUQPZml7HUFgA',
          icon: './assets/shared/icons/youtubemusic.png'
        },
        {
          id: 'applemusic',
          label: 'Apple Music',
          url: 'https://music.apple.com/us/artist/diev/1586153318',
          icon: './assets/shared/icons/applemusic.png'
        },
        {
          id: 'amazonmusic',
          label: 'Amazon Music',
          url: 'https://music.amazon.com.br/artists/B00F5I7CC6/diev',
          icon: './assets/shared/icons/amazonmusic.png'
        },
        {
          id: 'soundcloud',
          label: 'SoundCloud',
          url: 'https://soundcloud.com/die_v/tracks',
          icon: './assets/shared/icons/soundcloud.png'
        },
        {
          id: 'deezer',
          label: 'Deezer',
          url: 'https://www.deezer.com/en/artist/5170963',
          icon: './assets/shared/icons/deezer.png'
        }
      ];

      // Update the fallback list with real Instagram thumbnails when needed.
      const CLOTHES_FALLBACK = [
        { img: './assets/themes/bliss98/icons/clothes.png', url: 'https://www.instagram.com/blissworldweb/' },
        { img: './assets/themes/bliss98/icons/clothes.png', url: 'https://www.instagram.com/blissworldweb/' },
        { img: './assets/themes/bliss98/icons/clothes.png', url: 'https://www.instagram.com/blissworldweb/' },
        { img: './assets/themes/bliss98/icons/clothes.png', url: 'https://www.instagram.com/blissworldweb/' },
        { img: './assets/themes/bliss98/icons/clothes.png', url: 'https://www.instagram.com/blissworldweb/' },
        { img: './assets/themes/bliss98/icons/clothes.png', url: 'https://www.instagram.com/blissworldweb/' }
      ];
      const DIEV_INSTAGRAM_FALLBACK = Array.from({ length:6 }, () => ({
        img:'./assets/themes/bliss98/icons/diev.png',
        url:'https://www.instagram.com/die.verson/'
      }));

      const VIDEO_CHANNEL_URL = 'https://www.youtube.com/@DIEVBLISS';

      // Add new poems here. Always provide body_en and body_pt.
      const POEMS = [
        {
          id: 'evolve',
          title: 'Evolve', title_en: 'Evolve',
          body_en: `To evolve is to change
More than it is to progress
The human race is in its teenager phase
We break everything
And apologize for nothing

And the ones closer to the truth
Are the ones who say, “I know nothing”

But it’s different when it comes from the temple
And when it comes from the streets
Because insanity is a common trait
Associated with unearned wisdom`,
          body_pt: `Evoluir é mudar
Mais do que é progredir
A raça humana vive sua fase adolescente
Quebramos tudo
E não pedimos desculpas por nada

E os que estão mais perto da verdade
São os que dizem: “Eu nada sei”

Mas é diferente quando vem do templo
E quando vem das ruas
Porque a insanidade é um traço comum
Associado à sabedoria não conquistada`
        },
        {
          id: 'tedio',
          title: 'Tedio', title_en: 'Boredom',
          body_en: `Boredom

The walls bore me
The floor bores me
The blue sky with the bright sun bores me
Sometimes I think I understand
But the eternal boredom ends up taking me
I think about having a beer
Maybe that will cheer me up
The idea excites more than the act
After the first sip
I feel only boredom
They told me that growing old was good
Knowledge
Maturity
All of that brought me boredom
Now I sit doing nothing inside buildings
Waiting for the invitation that changes
The novelty that arrives
While I carry a cigarette
Around the boredom
In the idea I am happy
In the idea I am free and excited
In the act I find myself dull
In this eternal hell of boredom`,
          body_pt: `Tedio

As paredes me entediam
O chão me entedia
O céu azul com o sol brilhando me entedia
As vezes acho que entendo
Mas o tédio eterno acaba me tomando
Penso em tomar uma cerveja
Talvez isso me anime
A ideia anima mais que o ato
Depois do primeiro gole
Sinto apenas o tédio
Me disseram que envelhecer era bom
Conhecimento
Amadurecimento
Tudo isso me trouxe tédio
Agora fico sem fazer nada dentro de prédios
Esperando o convite que mude
A novidade que traga
Enquanto trago um cigarro
Em volta do tédio
Na ideia sou feliz
Na ideia sou livre e animado
No ato me encontro chato
Nesse inferno eterno tédio`
        },
        {
          id: 'la-vai-ela',
          title: 'La vai ela', title_en: 'There She Goes',
          body_en: `There she goes

There she goes to the phone
There I go to the music and a distant stare
There we go, arguing
There we go, hating and loving each other
She drinks from my sip
We share the same visions
We argue hard about the differences
We fight
We love
We look at ourselves
Who are we
Two lost children
Two angry children
In the end we love each other
As always, we love each other`,
          body_pt: `La vai ela

La vai ela pro celular
La vai eu pra musica e olhar distante
La vamos nos discutindo
La vamos nos se odiando e se amando
Ela bebe do meu gole
Dividimos mesmas visões
Discutimos forte as diferenças
Brigamos
Nos amamos
No olhamos
Quem somo nos
Duas crianças perdidas
Duas crianças bravas
No fim nos amamos
Como sempre nos amamos`
        },
        {
          id: 'falta-de-palavras',
          title: 'A falta de palavras', title_en: 'At a Loss for Words',
          body_en: `The lack of words
Is the poet’s suicide
And she wanted me to try harder
To be with her
Cooking dinner
And I wanted to be far away
away`,
          body_pt: `A falta de palavras
É o suicido do poeta
E ela queria que eu me esforçasse mais
Pra estar com ela
Cozinhando a janta
E eu querendo estar longe
longe`
        },
        {
          id: 'no-fim-foi-isso',
          title: 'No fim foi isso', title_en: 'In the End, It Was This',
          body_en: `In the end, that was it
In the end, that was it
A balancing of egos
One had too much
Another had too little
But it is all right
The scale goes up and down
And in the end, maybe
It levels`,
          body_pt: `No fim foi isso
No fim foi isso
Um balanceamento de egos
Um tinha demais
Outro tinha de menos
Mas esta tudo bem
A balança sobe e desce
E no fim talvez
Nivele`
        },
        {
          id: 'sua-interpretacao',
          title: 'Sua interpretação', title_en: 'Your Interpretation',
          body_en: `Your interpretation

Why do I feel so much empathy
For the mad?

Me, who considers myself so sane

Did you read this in a sarcastic tone
Or not?`,
          body_pt: `Sua interpretação

Porque tenho tanta empatia
Pelos loucos?

Logo eu que me considero tão são

Você leu isso em tom de sarcasmo
Ou não?`
        },
        {
          id: 'um-sanduiche',
          title: 'Um sanduíche', title_en: 'A Sandwich',
          body_en: `A sandwich

When I see lives at the edge of the limit
I realize my life
doesn’t have enough strength
to drive me insane
While I sit at the table
to make a sandwich
My father speaks arrogantly
that no one does anything in this house
except him
So I get up
I pour myself a glass of coke
I observe things
And as always
they remain the same
They seem to never change
But I
I did something
A sandwich`,
          body_pt: `Um sanduíche

Quando vejo vidas a beira do limite
Percebo que a minha vida
não tem forças o suficiente
Para me enlouquecer
Enquanto me sento a mesa
para fazer um sanduíche
Meu pai fala com arrogância
que ninguém faz nada nessa casa
a não ser ele
Ai então me levanto
Me sirvo um copo de coca
Observo as coisas
E como sempre
se mantém iguais
Parecem nunca mudar
Mas eu
Eu fiz algo
Um sanduíche`
        },
        {
          id: 'conversas',
          title: 'Conversas', title_en: 'Conversations',
          body_en: `Conversations

Conversations are poems
That we throw against the wind
My life looks like yours
I did that to have this
I went through pains like yours
I smiled in some moments
I cried in others
I wish I had made more of these poems`,
          body_pt: `Conversas

Conversas são poesias
Que jogamos contra o vento
Minha vida parece com a sua
Eu fiz aquilo para ter isso
Eu passei por dores como a suas
Eu sorri em momentos
Eu chorei em outros
Queria ter feito mais dessas poesias`
        },
        {
          id: 'a-surpresa-em-sentir-se-livre',
          title: 'A surpresa em sentir-se livre', title_en: 'The Surprise of Feeling Free',
          body_en: `The surprise of feeling free

That feeling that catches me by surprise
In a trivial activity
In the midst of total boredom
That feeling of freedom
That arrives between a deep sigh
Arrives unexpectedly
Like the visit
Of an old friend`,
          body_pt: `A surpresa em sentir-se livre

Essa sensação que me pega de surpresa
Em uma atividade banal
Em meio ao tédio total
Essa sensação de liberdade
Que chega entre o suspiro profundo
Chega de surpresa
Como a visita
De um velho amigo`
        },
        {
          id: 'morte-e-compromisso',
          title: 'Morte e compromisso', title_en: 'Death and Commitment',
          body_en: `Death and commitment

Sometimes I feel taken over
By an idea
An idea that I can die
At any moment
Maybe now...
And that creates a fear
At the same time it creates an excitement
Because it is all so mysterious
How will I die?
What is death like?
And what comes after?
Then time passes
And all of that goes away
And I go back to worrying about life
And about my living problems
And I forget
I forget that death
Death doesn’t care about my commitments`,
          body_pt: `Morte e compromisso

As vezes me sinto tomado
Por uma ideia
Uma ideia de que posso morrer
A qualquer momento
Talvez agora...
E isso gera um medo
ao mesmo tempo que gera uma excitação
Porque é tudo tão misterioso
Como será que vou morrer?
Como será que é a morte?
E oque vem depois?
Ai então o tempo passa
E tudo isso vai embora
E volto a me preocupar com a vida
E com meus problemas de vivo
E me esqueço
Me esqueço de que a morte
A morte não liga pro meus compromissos`
        },
        {
          id: 'quieto',
          title: 'Quieto', title_en: 'Quiet',
          body_en: `Quiet

All my life I have always found myself
Quiet
In the middle of people always
Quiet
In the middle of family
Quiet
In the middle of friends
Quiet
In the middle of women
Quiet
All my life I have always been very quiet
What should I say?
What difference would it make?
I don’t know
Now I will be silent

2019`,
          body_pt: `Quieto

Minha vida inteira eu sempre me encontrei
Quieto
No meio das pessoas sempre
Quieto
No meio da família
Quieto
No meio dos amigos
Quieto
No meio das mulheres
Quieto
Minha vida inteira eu sempre fui muito quieto
Oque eu deveria dizer?
Que diferença faria?
Não sei
Agora vou me calar

2019`
        },
        {
          id: 'buffalo-branco-extinto',
          title: 'Buffalo branco extinto', title_en: 'Extinct White Buffalo',
          body_en: `Extinct white buffalo

In the streets people look at me with strangeness
People who spend their whole lives seeing their own reflection
Wherever they go they always see the same
And when something like this appears, they find it strange
A figure so different
So rare
Strange
And interesting
Among the buffalo
I am the extinct white buffalo`,
          body_pt: `Buffalo branco extinto

Nas ruas pessoas me olham com estranheza
Pessoas que passam a vida toda vendo seu próprio reflexo
Aonde quer que vão veem sempre o mesmo
E quando algo assim aparece, estranham
Uma figura tão diferente
Tão rara
Estranha
E Interessante
Em meio aos buffalos
Eu sou o buffalo branco extinto`
        }
      ];

      function renderSnakeMarkup(app){
        const title = t(app?.titleKey || 'games.snake');
        return `
          ${GAME_RUNTIME_TOOLBAR_SLOT}
          <div class="snake-layout">
            <div class="snake-main">
              <div class="snake-header">
                <h2 class="snake-title" data-i18n="games.snake">${escapeHTML(title)}</h2>
              </div>
              <div class="bevel-in snake-board-stats">
                <div class="tiny"><span data-i18n="snake.score">Score:</span> <strong data-snake-score>0</strong></div>
                <div class="tiny"><span data-i18n="snake.highScore">High Score:</span> <strong data-snake-high>0</strong></div>
                <div class="tiny"><span data-i18n="snake.length">Length:</span> <strong data-snake-length>3</strong></div>
                <div class="tiny"><span data-i18n="snake.level">Level:</span> <strong data-snake-level>1</strong></div>
                <div class="tiny snake-bonus-hidden" aria-hidden="true"><span data-i18n="snake.bonus">Bonus:</span> <strong data-snake-bonus>--</strong></div>
              </div>
              <div class="snake-board bevel-in" id="snakeBoard">
                <canvas id="snakeCanvas" class="pixel" width="320" height="320"></canvas>
                <div class="snake-overlay hidden" id="snakeOverlay">
                  <div class="snake-overlay-box bevel">
                    <strong data-snake-overlay-title data-i18n="snake.gameOver">Game Over</strong>
                    <div class="tiny" data-snake-overlay-meta><span data-i18n="snake.score">Score:</span> <span data-snake-over-score>0</span></div>
                    <button class="btn bevel" type="button" data-snake-action="playAgain" data-snake-overlay-btn data-i18n="snake.playAgain">Play again</button>
                  </div>
                </div>
              </div>
              <div class="snake-action-row">
                <button class="btn bevel" type="button" data-snake-action="primary" data-i18n="snake.start">Start</button>
              </div>
            </div>
          </div>
        `;
      }

      function renderMinesweeperMarkup(){
        const difficulty = state.minesweeper?.difficulty || 'beginner';
        return `
          <div class="mine-shell">
            <div class="mine-header">
              <div class="mine-topbar">
                <div class="mine-title-wrap">
                  <h2 class="mine-title" data-i18n="games.minesweeper">Minesweeper</h2>
                  <p class="tiny mine-tagline" data-i18n="minesweeper.tagline">“Watch your step, one wrong move could be your last.”</p>
                </div>
                <button class="btn bevel" type="button" data-mine-action="restart" data-i18n="minesweeper.action.restart">Restart</button>
              </div>
              <div class="mine-controls">
                <label class="mine-control">
                  <span class="tiny" data-i18n="minesweeper.difficulty">Difficulty</span>
                  <select class="mine-select" name="minesweeper-difficulty" data-mine-setting="difficulty">
                    <option value="beginner"${difficulty === 'beginner' ? ' selected' : ''} data-i18n="minesweeper.difficulty.beginner">Beginner</option>
                    <option value="intermediate"${difficulty === 'intermediate' ? ' selected' : ''} data-i18n="minesweeper.difficulty.intermediate">Intermediate</option>
                    <option value="expert"${difficulty === 'expert' ? ' selected' : ''} data-i18n="minesweeper.difficulty.expert">Expert</option>
                  </select>
                </label>
                <button class="btn bevel" type="button" data-mine-action="new" data-i18n="minesweeper.action.new">New board</button>
              </div>
              <div class="mine-stats">
                <div class="tiny"><span data-i18n="minesweeper.minesLeft">Mines left:</span> <strong data-mine-mines-left>10</strong></div>
                <div class="tiny"><span data-i18n="minesweeper.timer">Timer:</span> <strong data-mine-timer>0</strong></div>
                <div class="tiny"><span data-i18n="minesweeper.score">Score:</span> <strong data-mine-score>0</strong></div>
                <div class="tiny"><span data-i18n="minesweeper.best">Best:</span> <strong data-mine-best>0</strong></div>
              </div>
            </div>
            <div class="mine-board-shell">
              <div class="mine-board-wrap" id="mineBoardWrap">
                <div class="mine-board" id="mineBoard" role="grid" aria-label="${escapeHTML(t('games.minesweeper'))}"></div>
              </div>
              <div class="mine-status-row">
                <div class="tiny" data-mine-status data-i18n="minesweeper.status.ready">Ready for the first click.</div>
                <div class="tiny mine-help" data-i18n="minesweeper.instructions.touch">On touch, tap to reveal or long press to flag.</div>
              </div>
            </div>
            <div class="mine-overlay hidden" id="mineOverlay">
              <div class="mine-overlay-box bevel">
                <strong data-mine-overlay-title data-i18n="minesweeper.overlay.win">Board cleared</strong>
                <div class="tiny"><span data-i18n="minesweeper.overlay.score">Final score:</span> <span data-mine-over-score>0</span></div>
                <div class="tiny"><span data-i18n="minesweeper.overlay.time">Time:</span> <span data-mine-over-time>0</span></div>
                <button class="btn bevel" type="button" data-mine-action="viewboard" data-i18n="minesweeper.overlay.viewBoard">View board</button>
                <button class="btn bevel" type="button" data-mine-action="playAgain" data-i18n="minesweeper.overlay.playAgain">Play again</button>
              </div>
            </div>
          </div>
        `;
      }

      function renderSettingsUserPicture(picture, className=''){
        if(!picture) return '';
        const presentation = picture.presentation || {};
        const fit = presentation.fit === 'cover' ? 'cover' : 'contain';
        const position = typeof presentation.position === 'string' ? presentation.position : '50% 50%';
        const scale = Number.isFinite(presentation.scale) ? presentation.scale : 1;
        const offsetX = Number.isFinite(presentation.offsetX) ? presentation.offsetX : 0;
        const offsetY = Number.isFinite(presentation.offsetY) ? presentation.offsetY : 0;
        const style = `--settings-user-fit:${fit};--settings-user-position:${escapeHTML(position)};--settings-user-scale:${scale};--settings-user-offset-x:${offsetX}px;--settings-user-offset-y:${offsetY}px`;
        return `<img class="${className}" src="${escapeHTML(picture.asset)}" alt="" style="${style}" />`;
      }


      const B98_SEEKER_TOOLBAR_ICON_REGISTRY = Object.freeze({
        back:'arrow-big-left', forward:'arrow-big-right', up:'folder-up', cut:'scissors', copy:'files', paste:'clipboard-list', undo:'undo-2', delete:'x', properties:'file-check-2'
      });

      function renderBliss98SeekerContent(){
        const icon = (id, file, label, size=16) => getThemedIconHtml({ id, icon:'app', iconFile:file }, label, size);
        const toolbarGlyph = (name) => {
          const asset = B98_SEEKER_TOOLBAR_ICON_REGISTRY[name];
          return asset ? `<svg class="b98-seeker-toolbar-glyph" data-b98-toolbar-icon="${asset}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><use href="./assets/themes/bliss98/icons/seeker-toolbar/${asset}.svg#icon"></use></svg>` : '';
        };
        const glyph = (name) => {
          const paths = {
            'mode-large':'<path d="M1 1H7V7H1Z M9 1H15V7H9Z M1 9H7V15H1Z M9 9H15V15H9Z"/>', 'mode-small':'<path d="M1 1H4V4H1Z M6 1H9V4H6Z M11 1H14V4H11Z M1 6H4V9H1Z M6 6H9V9H6Z M11 6H14V9H11Z M1 11H4V14H1Z M6 11H9V14H6Z M11 11H14V14H11Z"/>', 'mode-list':'<path d="M1 1H3V3H1Z M5 2H15M1 6H3V8H1Z M5 7H15M1 11H3V13H1Z M5 12H15"/>', 'mode-details':'<path d="M1 1H15V15H1Z M1 5H15M6 1V15M11 5V15M1 10H15"/>', chevron:'<path d="M3 5H5V7H7V9H9V7H11V5H13"/>', search:'<path d="M3 3H9V4H10V10H9V11H8V12H11V13H13V14H11V13H10V12H8V11H4V10H3Z M5 5V9H8V5Z"/>', location:'<path d="M8 14H7V13H6V12H5V10H4V8H3V5H4V3H5V2H11V3H12V5H13V8H12V10H11V12H10V13H9V14Z M6 5H10V8H6Z"/>'
          };
          return `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">${paths[name] || ''}</g></svg>`;
        };
        const tool = (command, labelKey, iconName, disabled=false) => `<button class="b98-toolbar-button" type="button" data-seeker-command="${command}" aria-label="${escapeHTML(t(labelKey))}" title="${escapeHTML(t(labelKey))}"${disabled ? ' disabled aria-disabled="true"' : ''}><span class="b98-toolbar-icon">${toolbarGlyph(iconName)}</span><span class="b98-toolbar-label">${escapeHTML(t(labelKey))}</span></button>`;
        return `
          <div class="seeker-shell b98-seeker" data-seeker-shell="1">
            <div class="b98-seeker-toolbar" data-seeker-toolbar="1">
              <div class="b98-seeker-tool-group" role="group" aria-label="${escapeHTML(t('seeker.nav'))}">
                ${tool('back','seeker.back','back',true)}${tool('forward','seeker.forward','forward',true)}${tool('up','seeker.action.up','up',true)}
              </div>
              <span class="b98-seeker-toolbar-separator" aria-hidden="true"></span>
              <div class="b98-seeker-tool-group" role="group" aria-label="${escapeHTML(t('seeker.editTools'))}">
                ${tool('cut','seeker.action.cut','cut',true)}${tool('copy','seeker.action.copy','copy',true)}${tool('paste','seeker.action.paste','paste',true)}
              </div>
              <span class="b98-seeker-toolbar-separator" aria-hidden="true"></span>
              <div class="b98-seeker-tool-group" role="group" aria-label="${escapeHTML(t('seeker.undoTools'))}">
                ${tool('undo','seeker.action.undo','undo',true)}
              </div>
              <span class="b98-seeker-toolbar-separator" aria-hidden="true"></span>
              <div class="b98-seeker-tool-group" role="group" aria-label="${escapeHTML(t('seeker.fileTools'))}">
                ${tool('delete','seeker.action.delete','delete',true)}${tool('properties','seeker.action.properties','properties',true)}
              </div>
              <span class="b98-seeker-toolbar-separator" aria-hidden="true"></span>
              <div class="b98-seeker-views" data-seeker-views-picker="1">
                <button class="b98-toolbar-button b98-toolbar-views" type="button" data-seeker-views-toggle aria-haspopup="menu" aria-expanded="false" aria-label="${escapeHTML(t('seeker.view'))}" title="${escapeHTML(t('seeker.view'))}"><span class="b98-toolbar-icon" aria-hidden="true"><span class="b98-toolbar-view-grid"><span class="b98-toolbar-view-tile"></span><span class="b98-toolbar-view-tile"></span><span class="b98-toolbar-view-tile"></span><span class="b98-toolbar-view-tile"></span></span>${glyph('chevron')}</span><span class="b98-toolbar-label">${escapeHTML(t('seeker.view'))}</span></button>
                <div class="b98-seeker-view-menu hidden" role="menu" aria-label="${escapeHTML(t('seeker.view'))}">
                  <button class="menu-item" type="button" role="menuitemradio" data-seeker-view="large-icons" aria-checked="true"><span class="b98-seeker-view-marker" aria-hidden="true"></span>${glyph('mode-large')}<span>${escapeHTML(t('seeker.view.icons'))}</span></button>
                  <button class="menu-item" type="button" role="menuitemradio" data-seeker-view="small-icons" aria-checked="false"><span class="b98-seeker-view-marker" aria-hidden="true"></span>${glyph('mode-small')}<span>${escapeHTML(t('seeker.view.smallIcons'))}</span></button>
                  <button class="menu-item" type="button" role="menuitemradio" data-seeker-view="list" aria-checked="false"><span class="b98-seeker-view-marker" aria-hidden="true"></span>${glyph('mode-list')}<span>${escapeHTML(t('seeker.view.list'))}</span></button>
                  <button class="menu-item" type="button" role="menuitemradio" data-seeker-view="details" aria-checked="false"><span class="b98-seeker-view-marker" aria-hidden="true"></span>${glyph('mode-details')}<span>${escapeHTML(t('seeker.view.details'))}</span></button>
                </div>
              </div>
            </div>

            <div class="b98-seeker-address">
              <span class="b98-seeker-address-label" data-i18n="seeker.address">${escapeHTML(t('seeker.address'))}</span>
              <div class="b98-seeker-address-well">
                <span class="b98-seeker-address-icon" data-seeker-address-icon="1">${glyph('location')}</span>
                <nav class="b98-seeker-breadcrumbs" data-seeker-breadcrumbs="1" aria-label="${escapeHTML(t('seeker.address'))}"></nav>
                <button class="b98-address-dropdown" type="button" data-seeker-address-toggle aria-label="${escapeHTML(t('seeker.address'))}" aria-haspopup="listbox" aria-expanded="false"><span class="b98-address-dropdown-triangle" aria-hidden="true"></span></button>
                <div class="b98-seeker-address-menu hidden" role="listbox" aria-label="${escapeHTML(t('seeker.address'))}" data-seeker-address-menu="1"></div>
              </div>
              <label class="b98-seeker-search" aria-label="${escapeHTML(t('seeker.search'))}">
                <span aria-hidden="true"><svg class="b98-seeker-search-icon" viewBox="0 0 24 24" focusable="false" shape-rendering="crispEdges"><use href="./assets/themes/bliss98/icons/seeker-toolbar/search.svg#icon"></use></svg></span>
                <input class="b98-input" type="search" name="seeker-search" data-seeker-search="1" data-i18n-placeholder="seeker.search.placeholder" placeholder="${escapeHTML(t('seeker.search.placeholder'))}" />
              </label>
            </div>

            <div class="b98-seeker-workspace">
              <aside class="b98-seeker-info" data-seeker-info-panel="1" aria-live="polite" tabindex="-1">
                <div class="b98-seeker-info-location">
                  <span class="b98-seeker-info-icon" data-seeker-info-icon="1">${icon('seeker-info-desktop','./assets/themes/bliss98/icons/desktop.png',t('seeker.section.desktop'),32)}</span>
                  <strong class="b98-seeker-info-title" data-seeker-info-title="1">${escapeHTML(t('seeker.section.desktop'))}</strong>
                </div>
                <div class="b98-seeker-info-accent" aria-hidden="true"></div>
                <div class="b98-seeker-info-object hidden" data-seeker-info-object="1">
                  <span class="b98-seeker-info-object-icon" data-seeker-info-object-icon="1" aria-hidden="true"></span>
                  <strong class="b98-seeker-info-selected-name" data-seeker-info-selected-name="1"></strong>
                </div>
                <dl class="b98-seeker-info-list hidden" data-seeker-info-list="1">
                  <div><dt data-i18n="seeker.detail.type">${escapeHTML(t('seeker.detail.type'))}</dt><dd data-seeker-info-type="1"></dd></div>
                  <div><dt data-i18n="seeker.detail.size">${escapeHTML(t('seeker.detail.size'))}</dt><dd data-seeker-info-size="1"></dd></div>
                </dl>
                <p class="b98-seeker-info-note" data-seeker-info-note="1">${escapeHTML(t('seeker.info.empty'))}</p>
                <div class="b98-seeker-trash-guidance hidden" data-seeker-trash-guidance="1">
                  <p data-i18n="seeker.trash.guidance">${escapeHTML(t('seeker.trash.guidance'))}</p>
                  <p data-seeker-trash-empty-state class="hidden" data-i18n="seeker.trash.emptyState">${escapeHTML(t('seeker.trash.emptyState'))}</p>
                  <p data-seeker-trash-empty-prompt data-i18n="seeker.trash.emptyPrompt">${escapeHTML(t('seeker.trash.emptyPrompt'))}</p>
                  <button class="b98-seeker-trash-empty-link" type="button" data-seeker-trash-empty="1" data-i18n="seeker.action.emptyTrash">${escapeHTML(t('seeker.action.emptyTrash'))}</button>
                  <p data-seeker-trash-restore-prompt class="hidden" data-i18n="seeker.trash.restorePrompt">${escapeHTML(t('seeker.trash.restorePrompt'))}</p>
                </div>
              </aside>
              <main class="b98-seeker-main">
                <div class="seeker-items seeker-items-icons b98-scroll-region b98-seeker-items" data-seeker-items="1" tabindex="0" aria-label="${escapeHTML(t('seeker.items'))}"></div>
              </main>
            </div>
            <footer class="b98-statusbar b98-seeker-status" aria-label="${escapeHTML(t('seeker.status'))}">
              <span class="b98-status-cell" data-seeker-status-count="1">0 ${escapeHTML(t('seeker.itemLabel'))}</span>
              <span class="b98-status-cell" data-seeker-status-size="1">${escapeHTML(t('seeker.size.unknown'))}</span>
              <span class="b98-status-cell b98-seeker-status-location" data-seeker-status-location="1"><span data-seeker-status-location-icon="1">${icon('seeker-status-desktop','./assets/themes/bliss98/icons/desktop.png',t('seeker.section.desktop'),16)}</span><span data-seeker-status-location-name="1">${escapeHTML(t('seeker.section.desktop'))}</span></span>
            </footer>
            <div class="b98-seeker-popup-layer" data-seeker-popup-layer="1" aria-label="${escapeHTML(t('seeker.menuBar'))}"></div>
          </div>`;
      }

      const renderLegacySeekerContent = () => `
          <div class="seeker-shell" data-seeker-shell="1">
            <div class="seeker-toolbar" data-seeker-toolbar="1">
              <div class="seeker-nav" role="group" aria-label="${escapeHTML(t('seeker.nav'))}">
                <button class="btn bevel seeker-btn" type="button" data-seeker-nav="back" aria-label="${escapeHTML(t('seeker.back'))}">&#9664;</button>
                <button class="btn bevel seeker-btn" type="button" data-seeker-nav="forward" aria-label="${escapeHTML(t('seeker.forward'))}">&#9654;</button>
              </div>
              <div class="seeker-view-modes" role="group" aria-label="${escapeHTML(t('seeker.view'))}">
                <button class="btn bevel seeker-btn" type="button" data-seeker-view="large-icons" aria-label="${escapeHTML(t('seeker.view.icons'))}">&#9638;</button>
                <button class="btn bevel seeker-btn" type="button" data-seeker-view="details" aria-label="${escapeHTML(t('seeker.view.details'))}">&#9776;</button>
              </div>
              <div class="seeker-location" data-seeker-location="1">
                <span class="seeker-location-icon" data-seeker-location-icon="1">${getThemedIconHtml({ id:'seeker-location', icon:'folder', iconFile:'./assets/themes/bliss98/icons/computer.png' }, t('seeker.section.desktop'), 16)}</span>
                <strong class="seeker-location-name" data-seeker-location-name="1">${t('seeker.section.desktop')}</strong>
              </div>
              <label class="seeker-search" aria-label="${escapeHTML(t('seeker.search'))}">
                <span class="seeker-search-icon" aria-hidden="true"></span>
                <input class="bevel-in" type="search" name="seeker-search" data-seeker-search="1" placeholder="${escapeHTML(t('seeker.search.placeholder'))}" />
              </label>
            </div>
            <div class="seeker-body">
              <aside class="seeker-sidebar">
                <section class="seeker-group">
                  <h3 class="seeker-group-title" data-i18n="seeker.group.devices">${t('seeker.group.devices')}</h3>
	                  <button class="seeker-side-item" type="button" data-seeker-open="device-macintosh" data-seeker-kind="device">
	                    <span class="seeker-side-icon">${getThemedIconHtml({ id:'seeker-device-mac', icon:'app', iconFile:'./assets/themes/bliss98/icons/computer.png' }, t('seeker.device.macintosh'), 16)}</span>
	                    <span data-seeker-device-mac-label="1">${escapeHTML(getSeekerComputerLabel())}</span>
	                  </button>
	                </section>
                <section class="seeker-group">
                  <h3 class="seeker-group-title" data-i18n="seeker.group.places">${t('seeker.group.places')}</h3>
	                  <button class="seeker-side-item" type="button" data-seeker-open="desktop">
	                    <span class="seeker-side-icon">${getThemedIconHtml({ id:'seeker-place-desktop', icon:'app', iconFile:'./assets/themes/bliss98/icons/desktop.png' }, t('seeker.section.desktop'), 16)}</span>
	                    <span data-i18n="seeker.section.desktop">${t('seeker.section.desktop')}</span>
	                  </button>
	                  <button class="seeker-side-item" type="button" data-seeker-open="applications">
	                    <span class="seeker-side-icon">${getThemedIconHtml({ id:'seeker-place-apps', icon:'app', iconFile:'./assets/themes/bliss98/icons/applications.png' }, t('seeker.section.applications'), 16)}</span>
	                    <span data-i18n="seeker.section.applications">${t('seeker.section.applications')}</span>
	                  </button>
	                  <button class="seeker-side-item" type="button" data-seeker-open="documents">
	                    <span class="seeker-side-icon">${getThemedIconHtml({ id:'seeker-place-docs', icon:'file', iconFile:'./assets/themes/bliss98/icons/documents.png' }, t('seeker.section.documents'), 16)}</span>
	                    <span data-i18n="seeker.section.documents">${t('seeker.section.documents')}</span>
	                  </button>
                  <button class="seeker-side-item" type="button" data-seeker-open="trash">
                    <span class="seeker-side-icon">${getThemedIconHtml({ id:'seeker-place-trash', icon:'trash', iconFile:getTrashIconFile }, t('seeker.section.trash'), 16)}</span>
                    <span data-i18n="seeker.section.trash">${t('seeker.section.trash')}</span>
                  </button>
                </section>
	                <section class="seeker-group">
	                  <h3 class="seeker-group-title" data-i18n="seeker.group.searchFor">${t('seeker.group.searchFor')}</h3>
	                  <button class="seeker-side-item" type="button" data-seeker-open="recent">
	                    <span class="seeker-side-icon">${getThemedIconHtml({ id:'seeker-place-recent', icon:'settings', iconFile:'./assets/themes/bliss98/icons/recents.png' }, t('seeker.section.recent'), 16)}</span>
	                    <span data-i18n="seeker.section.recent">${t('seeker.section.recent')}</span>
	                  </button>
	                </section>
              </aside>
              <section class="seeker-main">
                <div class="seeker-main-header">
                  <span data-seeker-main-title="1">${t('seeker.section.desktop')}</span>
                  <button class="seeker-trash-empty hidden" type="button" data-seeker-trash-empty="1">empty</button>
                </div>
                <div class="seeker-items seeker-items-icons" data-seeker-items="1"></div>
              </section>
            </div>
            <div class="seeker-footer">
              <span data-seeker-status="1">0 ${t('seeker.itemLabel')}</span>
            </div>
          </div>
        `;
      const CONTENT = {
        seeker: () => document.body.dataset.theme === 'bliss98' ? renderBliss98SeekerContent() : renderLegacySeekerContent(),
        about: () => `
          <div class="about-panel">
            <div class="about-copy">
              <p>${t('about.p1')}</p>
              <p>${t('about.p2')}</p>
              <p>${t('about.p3')}</p>
              <p>${t('about.p4')}</p>
              <p>${t('about.p5')}</p>
              <p>${t('about.p6')}</p>
              <p>And we tell the truth... even when we lie!</p>
            </div>
            <div class="about-gif-wrap">
              <img class="pixel about-gif" src="./assets/shared/animations/3drotate.gif" alt="BLISS 3D rotate" loading="lazy" />
            </div>
          </div>
        `,
        clothes: () => `
          <p class="tiny" data-i18n="clothes.subtitle">${t('clothes.subtitle')}</p>
          <div class="clothes-grid" id="clothesGrid"></div>
          <div class="tiny clothes-status" id="clothesStatus" data-i18n="clothes.loading">${t('clothes.loading')}</div>
        `,
        music: () => `
  <p style="margin:0 0 10px 0;">${t('music.subtitle')}</p>

  <div class="music-grid">
    ${MUSIC_LINKS.map(link => `
      <button class="music-item" type="button" data-music-id="${link.id}" data-music-link="${link.url}">
        <div class="music-icon">
          <img src="${link.icon}" width="64" height="64" alt="${link.label}" style="display:block;" />
        </div>
        <span class="music-label" style="font-weight:700;">${link.label}</span>
      </button>
    `).join('')}
  </div>

  <div class="hr98"></div>
  <div class="tiny">${t('music.tip')}</div>
`,

        mediaplayer: () => `
          <div class="mp-app-shell">
            <div class="mp-app-titlebar" data-drag="1">
              <div class="title-controls">
                <div class="wctl bevel" title="${t('win.close')}" data-action="close">×</div>
                <div class="wctl bevel" title="${t('win.minimize')}" data-action="min">_</div>
                <div class="wctl bevel" title="${t('win.maximize')}" data-action="max">&#x25A1;</div>
              </div>
              <div class="title-left">
                <span class="win-title-icon" data-win-title-icon="1" style="width:16px;height:16px;display:inline-flex;">${getThemedIconHtml((APPS.find(app => app.id === 'mediaplayer') || { id:'mediaplayer', icon:'music', iconFile:'./assets/themes/bliss98/icons/bliss-mediaplayer.png' }), t('app.mediaplayer'), 16)}</span>
                <strong data-i18n="app.mediaplayer">${t('app.mediaplayer')}</strong>
              </div>
            </div>

            <div class="mp-app-main">
              <div class="mp-mini">
                <audio id="mpAudio" preload="metadata"></audio>

                <div class="mp-top-chrome">
                  <div class="mp-toolbar-row">
                    <div class="mp-transport-pack">
                      <div class="mp-pill-controls">
                        <button class="mp-round-btn" type="button" data-mp-action="prev" title="${t('player.prev')}">⏮</button>
                        <button class="mp-round-btn" type="button" data-mp-action="toggle" title="${t('player.play')}">▶</button>
                        <button class="mp-round-btn" type="button" data-mp-action="next" title="${t('player.next')}">⏭</button>
                      </div>
                      <div class="mp-vol-line">
                        <span class="mp-vol-icon" data-i18n="player.vol">${t('player.vol')}</span>
                        <input id="mpVol" class="retro-slider mp-vol-slider" type="range" min="0" max="1" step="0.01" value="0.1" />
                      </div>
                    </div>

                    <div class="mp-display-zone">
                      <div class="mp-display">
                        <div class="mp-display-top">
                          <span class="mp-display-title" id="mpNow">—</span>
                        </div>
                        <div class="mp-display-bottom">
                          <span class="mp-display-elapsed"><span data-mp-current>0:00</span> / <span data-mp-total>--:--</span></span>
                        </div>
                        <div class="mp-seek-row">
                          <span class="mp-seek-diamond">◆</span>
                          <input class="retro-slider" id="mpSeek" type="range" min="0" max="1000" step="1" value="0" />
                          <span class="mp-seek-dot">•</span>
                        </div>
                      </div>
                    </div>

                    <div class="mp-right-tools">
                      <div class="mp-search-top">
                        <label class="mp-search-wrap" for="mpSearch">
                          <span class="mp-search-icon" aria-hidden="true"></span>
                          <input id="mpSearch" type="search" data-i18n-placeholder="player.search" placeholder="Search" />
                        </label>
                        <button class="mp-browse-btn" type="button" aria-label="Browse audio files" data-i18n-aria="aria.playerBrowse">
                          <span class="mp-eye-dot">◉</span>
                        </button>
                      </div>
                      <div class="mp-search-labels">
                        <span data-i18n="player.search">Search</span>
                        <span data-i18n="player.browse">Browse</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="mp-library-shell">
                  <div class="mp-source-panel">
                    <div class="mp-source-head" data-i18n="player.source">Source</div>
                    <div class="mp-source-list">
                      <button class="mp-source-item active" type="button">
                        <span class="mp-source-glyph icon-library"></span>
                        <span data-i18n="player.source.library">Library</span>
                      </button>
                      <button class="mp-source-item" type="button">
                        <span class="mp-source-glyph icon-podcast"></span>
                        <span data-i18n="player.source.podcasts">Podcasts</span>
                      </button>
                      <button class="mp-source-item" type="button">
                        <span class="mp-source-glyph icon-party"></span>
                        <span data-i18n="player.source.partyShuffle">Party Shuffle</span>
                      </button>
                      <button class="mp-source-item" type="button">
                        <span class="mp-source-glyph icon-radio"></span>
                        <span data-i18n="player.source.radio">Radio</span>
                      </button>
                      <button class="mp-source-item" type="button">
                        <span class="mp-source-glyph icon-store"></span>
                        <span data-i18n="player.source.musicStore">Music Store</span>
                      </button>
                      <button class="mp-source-item" type="button">
                        <span class="mp-source-glyph icon-arrow"></span>
                        <span data-i18n="player.source.recentlyPlayed">Recently Played</span>
                      </button>
                      <button class="mp-source-item" type="button">
                        <span class="mp-source-glyph icon-arrow"></span>
                        <span data-i18n="player.source.top25">Top 25 Most Played</span>
                      </button>
                    </div>
                  </div>

                  <div class="mp-track-panel">
                    <div class="mp-track-head">
                      <span data-i18n="player.column.name">Name</span>
                      <span></span>
                      <span data-i18n="player.column.time">Time</span>
                      <span data-i18n="player.column.artist">Artist</span>
                      <span data-i18n="player.column.album">Album</span>
                    </div>
                    <div class="mp-list" id="mpList"></div>
                  </div>
                </div>

                <div class="mp-footer-controls">
                  <div class="mp-toolbar-left">
                    <button class="mp-tool-btn" type="button" data-mp-action="add" title="${t('player.addSongs')}">+</button>
                    <button class="mp-tool-btn hidden" type="button" data-mp-action="reimport" title="${t('player.reimport')}">↻</button>
                    <button class="mp-tool-btn" type="button" data-mp-action="shuffle" data-mp-glyph="1" title="${t('player.shuffle')}">⤮</button>
                    <button class="mp-tool-btn" type="button" data-mp-action="repeat" data-mp-glyph="1" title="${t('player.repeat')}">↺</button>
                  </div>
                  <div class="mp-library-stats" id="mpStats">BLISS Library</div>
                  <div class="mp-status" id="mpMsg"></div>
                  <div class="mp-toolbar-right">
                    <button class="mp-tool-btn mp-tool-btn-mini" type="button" aria-label="View options" data-i18n-aria="aria.playerView">▥</button>
                    <button class="mp-tool-btn mp-tool-btn-mini" type="button" aria-label="Mark as favorite" data-i18n-aria="aria.playerFavorite">*</button>
                    <button class="mp-tool-btn mp-tool-btn-mini" type="button" aria-label="More options" data-i18n-aria="aria.playerMore">▴</button>
                  </div>
                  <div class="mp-corner-grip">◢</div>
                </div>

                <div class="tiny mp-drop hidden" id="mpDropHint" data-i18n="player.drop">Drop audio files here</div>
                <input id="mpFileInput" class="hidden" type="file" multiple accept=".flac,.mp3,.wav,.ogg,audio/*" />
              </div>
            </div>
          </div>
        `,

        art: () => `
          <section class="artists-scene" aria-label="${t('app.art')}">
            <div class="artists-dim" aria-hidden="true"></div>
            <img class="artists-center-gif pixel" src="./assets/shared/animations/bliss.gif" alt="" />
            <div class="artists-content">
              <div class="artists-list">
                <a class="artists-item" href="https://www.instagram.com/die.verson/" target="_blank" rel="noopener noreferrer">
                  <span class="artists-name">DIEV</span>
                  <span class="artists-role">Music, Designer, Video</span>
                </a>
                <a class="artists-item" href="https://www.instagram.com/yasminsaccol/" target="_blank" rel="noopener noreferrer">
                  <span class="artists-name">Yasmin</span>
                  <span class="artists-role">Fashion, Video</span>
                </a>
                <a class="artists-item" href="https://www.instagram.com/rafacamponogara/" target="_blank" rel="noopener noreferrer">
                  <span class="artists-name">Rafa</span>
                  <span class="artists-role">Tattoo</span>
                </a>
                <a class="artists-item" href="https://www.instagram.com/raffzzz_mafu/" target="_blank" rel="noopener noreferrer">
                  <span class="artists-name">Raffz</span>
                  <span class="artists-role">Fashion</span>
                </a>
                <a class="artists-item" href="https://www.instagram.com/sujeirapermanente?stkn=MTdraWh3aHhpN2FxeQ==" target="_blank" rel="noopener noreferrer">
                  <span class="artists-name">Sujeirapermanente</span>
                  <span class="artists-role">Music, Painter, Drawings</span>
                </a>
              </div>
            </div>
          </section>
        `,
        games: (skipRegisteredRuntimeRenderer = false) => {
          const gameApp = getGameById(state.games.view);
          const runtime = gameApp?.game?.runtime;
          if(!skipRegisteredRuntimeRenderer && typeof runtime?.renderMarkup === 'function'){
            const customMarkup = runtime.renderMarkup(gameApp);
            if(typeof customMarkup === 'string') return composeGameRuntimeMarkup(gameApp, customMarkup);
          }
          if(runtime?.renderer === 'dope-skate'){
            return `
              <div class="skate-shell">
                ${GAME_RUNTIME_TOOLBAR_SLOT}
                <div class="skate-screen" id="skateScreen">
                    <div class="skate-canvas-wrap">
                      <canvas id="skateCanvas" class="pixel" width="640" height="360"></canvas>
                    </div>
                    <div class="skate-hud" id="skateHud">
                      <div class="skate-hud-zone skate-hud-tl">
                        <div class="skate-hud-card skate-hud-card-stats">
                          <div class="skate-hud-line">
                            <div><span data-i18n="skate.hud.score">Score</span>: <strong data-skate-score>0</strong></div>
                            <div><span data-i18n="skate.hud.combo">Combo</span>: <strong data-skate-combo>1x</strong></div>
                            <div><span data-i18n="skate.hud.best">Best</span>: <strong data-skate-best>0</strong></div>
                            <div><span data-i18n="skate.hud.cds">CDs</span>: <strong data-skate-cds>0</strong></div>
                          </div>
                        </div>
                      </div>
                      <div class="skate-hud-zone skate-hud-tc">
                        <div class="skate-hud-card skate-hud-card-combo">
                          <div class="skate-combo-list" data-skate-combo-list></div>
                        </div>
                      </div>
                      <div class="skate-hud-zone skate-hud-tr">
                        <div class="skate-hud-card skate-hud-card-bliss">
                          <div class="skate-bliss-strip" data-skate-bliss></div>
                        </div>
                        <div class="skate-balance hidden" id="skateBalance">
                          <span class="tiny" data-i18n="skate.grind.balance">Balance</span>
                          <div class="skate-balance-bar"><span class="skate-balance-indicator" data-skate-balance-indicator></span></div>
                        </div>
                      </div>
                      <div class="skate-hud-zone skate-hud-bl">
                        <div class="skate-mission-box skate-mission-box-primary" data-skate-mission-box>
                          <div class="skate-mission-head-row">
                            <span class="tiny skate-mission-head">Mission</span>
                            <span class="tiny skate-mission-tier" data-skate-mission-tier>EASY</span>
                          </div>
                          <div class="skate-mission-title-row">
                            <strong data-skate-mission-title>Hit 3 grinds</strong>
                            <span data-skate-mission-count>0/3</span>
                          </div>
                          <div class="tiny skate-mission-reward" data-skate-mission-reward>Reward +2 CD | +260 pts</div>
                          <div class="tiny skate-mission-streak" data-skate-mission-streak>Streak x0</div>
                          <div class="skate-mission-progress"><span data-skate-mission-meter></span></div>
                        </div>
                      </div>
                      <div class="skate-hud-zone skate-hud-bc">
                        <div class="skate-hud-card skate-hud-card-decay">
                          <div class="skate-combo-decay">
                            <span class="tiny">Combo decay</span>
                            <div class="skate-combo-meter"><span data-skate-combo-meter></span></div>
                          </div>
                        </div>
                      </div>
                      <div class="skate-hud-zone skate-hud-br">
                        <div class="skate-hud-card skate-hud-card-landing">
                          <div class="skate-landing-indicator" data-skate-landing-indicator>Landing: --</div>
                        </div>
                      </div>
                    </div>
                    <div class="skate-overlay" id="skateMenuOverlay">
                      <div class="skate-menu">
                        <div class="skate-menu-header">
                          <div class="skate-menu-title" data-i18n="games.dopeSkate">Dope Skate</div>
                          <div class="skate-menu-actions">
                            <button class="skate-btn ghost" type="button" data-skate-action="resume" data-i18n="skate.action.resume">Resume</button>
                          </div>
                        </div>
                        <div class="skate-tabs">
                          <button class="skate-tab" type="button" data-skate-tab="play" data-i18n="skate.menu.play">Play</button>
                          <button class="skate-tab" type="button" data-skate-tab="settings" data-i18n="skate.menu.settings">Settings</button>
                          <button class="skate-tab" type="button" data-skate-tab="shop" data-i18n="skate.menu.shop">Shop</button>
                          <button class="skate-tab" type="button" data-skate-tab="howto" data-i18n="skate.menu.howto">How to play</button>
                          <button class="skate-tab" type="button" data-skate-tab="leaderboard" data-i18n="skate.menu.leaderboard">Leaderboard</button>
                        </div>
                        <div class="skate-menu-panels">
                          <div class="skate-panel active" data-skate-panel="play">
                            <p class="skate-panel-text" data-i18n="skate.menu.playDesc">Endless run through the city. Jump obstacles, keep the combo alive.</p>
                            <div class="skate-panel-actions">
                              <button class="skate-btn primary" type="button" data-skate-action="start" data-i18n="skate.action.start">Start run</button>
                              <button class="skate-btn ghost" type="button" data-skate-action="resume" data-i18n="skate.action.resume">Resume</button>
                            </div>
                          </div>
                          <div class="skate-panel" data-skate-panel="settings">
                            <div class="skate-panel-title" data-i18n="skate.menu.settings">Settings</div>
                            <div class="skate-shop-grid">
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.settings.difficulty">Difficulty</strong>
                                <select class="skate-select" data-skate-setting="difficulty" name="dope-skate-difficulty">
                                  <option value="easy" data-i18n="skate.settings.difficultyEasy">Easy</option>
                                  <option value="medium" data-i18n="skate.settings.difficultyMedium">Medium</option>
                                  <option value="hard" data-i18n="skate.settings.difficultyHard">Hard</option>
                                </select>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.settings.sfx">Sound effects</strong>
                                <button class="skate-btn ghost" type="button" data-skate-setting="sfx" data-i18n="skate.settings.sfxOn">On</button>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.settings.hitboxes">Hitboxes</strong>
                                <button class="skate-btn ghost" type="button" data-skate-setting="hitboxes" data-i18n="skate.settings.hitboxesOff">Off</button>
                              </div>
                            </div>
                            <div class="skate-panel-actions">
                              <button class="skate-btn ghost" type="button" data-skate-action="menu" data-i18n="skate.action.back">Back to menu</button>
                            </div>
                          </div>
                          <div class="skate-panel" data-skate-panel="shop">
                            <div class="skate-panel-title" data-i18n="skate.menu.shop">Shop</div>
                            <div class="skate-tabs skate-shop-tabs">
                              <button class="skate-tab" type="button" data-skate-shop-tab="skater" data-i18n="skate.shop.skater">Skater</button>
                              <button class="skate-tab" type="button" data-skate-shop-tab="hat" data-i18n="skate.shop.hat">Hat</button>
                              <button class="skate-tab" type="button" data-skate-shop-tab="board" data-i18n="skate.shop.board">Skate</button>
                              <button class="skate-tab" type="button" data-skate-shop-tab="wheels" data-i18n="skate.shop.wheels">Wheels</button>
                              <button class="skate-tab" type="button" data-skate-shop-tab="ground" data-i18n="skate.shop.ground">Ground</button>
                              <button class="skate-tab" type="button" data-skate-shop-tab="background" data-i18n="skate.shop.background">Background</button>
                              <button class="skate-tab" type="button" data-skate-shop-tab="sky" data-i18n="skate.shop.sky">Sky</button>
                            </div>
                            <div class="skate-shop-header">
                              <div class="tiny" data-i18n="skate.shop.wallet">Wallet</div>
                              <strong data-skate-wallet>0</strong>
                            </div>
                            <div class="skate-shop-layout">
                              <div class="skate-shop-shelves" data-skate-shop-list></div>
                              <div class="skate-shop-preview">
                                <div class="skate-preview-stage" data-skate-preview-stage></div>
                                <div class="tiny skate-preview-status" data-skate-preview-status></div>
                                <div class="tiny" data-i18n="skate.shop.equipped">Equipped</div>
                                <div class="tiny" data-skate-equipped-list></div>
                              </div>
                            </div>
                            <div class="skate-panel-actions">
                              <button class="skate-btn ghost hidden" type="button" data-skate-action="revert-preview" data-skate-preview-reset data-i18n="skate.shop.useEquipped">Use equipped</button>
                              <button class="skate-btn ghost" type="button" data-skate-action="menu" data-i18n="skate.action.back">Back to menu</button>
                            </div>
                          </div>
                          <div class="skate-panel" data-skate-panel="howto">
                            <div class="skate-panel-title" data-i18n="skate.menu.howto">How to play</div>
                            <p class="skate-panel-text" data-i18n="skate.howto.body">Jump, throw tricks in the air, and link combos before you land.</p>
                            <div class="skate-shop-grid">
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.howto.controls">Controls</strong>
                                <span class="tiny" data-i18n="skate.howto.controlsDesc">Jump: Space/Up/X. Tricks: Z/X/C or Square/Triangle/Circle.</span>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.howto.trick1">Trick 1</strong>
                                <span class="tiny" data-i18n="skate.howto.trick1Desc">Kickflip in the air. Hold Left/Right for Heelflip.</span>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.howto.trick2">Trick 2</strong>
                                <span class="tiny" data-i18n="skate.howto.trick2Desc">Shuv-it in the air. Hold Left/Right for Varial Kickflip.</span>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.howto.trick3">Trick 3</strong>
                                <span class="tiny" data-i18n="skate.howto.trick3Desc">Hardflip in the air or on a grind.</span>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.howto.combo">Combos</strong>
                                <span class="tiny" data-i18n="skate.howto.comboDesc">Tricks only count in air or grind. Chain tricks before landing to raise the multiplier.</span>
                              </div>
                              <div class="skate-shop-item">
                                <strong data-i18n="skate.howto.grind">Grinds</strong>
                                <span class="tiny" data-i18n="skate.howto.grindDesc">Jump onto a rail, balance with Left/Right, and press Jump to exit.</span>
                              </div>
                            </div>
                            <div class="skate-panel-actions">
                              <button class="skate-btn ghost" type="button" data-skate-action="menu" data-i18n="skate.action.back">Back to menu</button>
                            </div>
                          </div>
                          <div class="skate-panel" data-skate-panel="leaderboard">
                            <div class="skate-panel-title" data-i18n="skate.menu.leaderboard">Leaderboard</div>
                            <p class="skate-panel-text" data-i18n="skate.leaderboard.body">Local and global records will show here.</p>
                            <div class="skate-shop-item">
                              <strong data-i18n="skate.leaderboard.local">Local best</strong>
                              <span class="tiny" data-skate-local-best>0</span>
                            </div>
                            <div class="skate-shop-item">
                              <strong data-i18n="skate.leaderboard.global">Global best</strong>
                              <span class="tiny" data-skate-global-best>—</span>
                            </div>
                            <div class="skate-panel-actions">
                              <button class="skate-btn ghost" type="button" data-skate-action="menu" data-i18n="skate.action.back">Back to menu</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="skate-overlay hidden" id="skateOverOverlay">
                      <div class="skate-over-box">
                        <strong data-i18n="skate.gameOver">Game Over</strong>
                        <div class="tiny"><span data-i18n="skate.over.base">Base</span>: <span data-skate-over-base>0</span></div>
                        <div class="tiny"><span data-i18n="skate.over.combo">Combo bonus</span>: <span data-skate-over-combo>0</span></div>
                        <div class="tiny"><span data-i18n="skate.over.bliss">BLISS bonus</span>: <span data-skate-over-bliss>0</span></div>
                        <div class="tiny"><span data-i18n="skate.over.total">Total</span>: <span data-skate-over-score>0</span></div>
                        <div class="tiny"><span data-i18n="skate.over.cds">CDs</span>: <span data-skate-over-cds>0</span></div>
                        <div class="tiny"><span data-i18n="skate.hud.best">Best</span>: <span data-skate-over-best>0</span></div>
                        <button class="skate-btn primary" type="button" data-skate-action="retry" data-i18n="skate.action.retry">Retry</button>
                        <button class="skate-btn ghost" type="button" data-skate-action="menu" data-i18n="skate.action.menu">Menu</button>
                      </div>
                    </div>
                </div>
              </div>
            `;
          }
          if(runtime?.type === 'iframe'){
            const title = t(gameApp.titleKey);
            const touchControls = runtime.capabilities?.touchControls === true
              ? `<button class="btn bevel doom-touch-controls" type="button" data-doom-touch-controls aria-pressed="false" data-i18n="games.doom.touchControls">${escapeHTML(t('games.doom.touchControls'))}</button>`
              : '';
            const gameAudio = runtime.capabilities?.audio === true ? gameAudioControlsHtml(createGameAudioInstanceSettings()) : '';
            const actions = [];
            if(runtime.capabilities?.fullscreen === true) actions.push(`<button class="btn bevel game-fullscreen-toggle" type="button" data-game-fullscreen data-i18n="games.fullscreen">${escapeHTML(t('games.fullscreen'))}</button>`);
            if(runtime.capabilities?.credits === true && gameApp.game?.credits) actions.push(`<button class="btn bevel doom-open-link" type="button" data-game-credits="${escapeHTML(gameApp.id)}" data-i18n="${escapeHTML(runtime.creditsKey || 'games.credits.title')}">${escapeHTML(t(runtime.creditsKey || 'games.credits.title'))}</button>`);
            return `
              <div class="${escapeHTML(runtime.shellClass || 'doom-shell')}">
                <div class="sewer-skater-toolbar">
                  <button class="btn bevel" type="button" data-games-action="back" data-i18n="games.back">Back</button>
                  <h2 data-i18n="${escapeHTML(gameApp.titleKey)}">${escapeHTML(title)}</h2>
                  ${touchControls}
                  ${gameAudio}
                  ${actions.length ? `<div class="game-player-actions">${actions.join('')}</div>` : ''}
                </div>
                <iframe class="${escapeHTML(runtime.frameClass || 'doom-player-frame')}"${runtime.capabilities?.audio === true ? ` data-game-audio-frame data-game-audio-message="${escapeHTML(runtime.communication?.messageTypes?.audio || 'bliss-game-audio')}"${runtime.communication?.volumeMethod ? ` data-game-audio-method="${escapeHTML(runtime.communication.volumeMethod)}"` : ''}` : ''} src="${escapeHTML(runtime.url)}" title="${escapeHTML(runtime.title || title)}" allow="${escapeHTML(runtime.allow || 'autoplay; fullscreen') }"></iframe>
              </div>
            `;
          }
          const allGameIds = sortGameIdsAlphabetically(getGamesHubIds());
          const playStats = getGamesPlayStats();
          const query = String(state.games.searchQuery || '').trim();
          const normalizeSearchText = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase(state.lang === 'pt' ? 'pt-BR' : 'en');
          let pageContent = '';

          if(query){
            const normalizedQuery = normalizeSearchText(query);
            const matches = allGameIds.filter(id => normalizeSearchText(getGameNameForSort(id)).includes(normalizedQuery));
            pageContent = renderGamesLibraryMarkup(matches, 'search', 'games.search.noResults');
          } else if(state.games.page === 'all-games'){
            pageContent = renderGamesLibraryMarkup(allGameIds, 'all-games');
          } else if(state.games.page === 'top-games'){
            const topGameIds = allGameIds
              .filter(id => Number(playStats[id]?.count) > 0)
              .sort((a, b)=>{
                const countDifference = Number(playStats[b]?.count || 0) - Number(playStats[a]?.count || 0);
                if(countDifference) return countDifference;
                const timeDifference = Date.parse(playStats[b]?.lastPlayedAt || 0) - Date.parse(playStats[a]?.lastPlayedAt || 0);
                return timeDifference || getGameNameForSort(a).localeCompare(getGameNameForSort(b), state.lang === 'pt' ? 'pt-BR' : 'en', { sensitivity:'base', numeric:true });
              });
            pageContent = renderGamesLibraryMarkup(topGameIds, 'top-games', 'games.library.emptyTop');
          } else if(state.games.page === 'recently-played'){
            const recentGameIds = allGameIds
              .filter(id => Number(playStats[id]?.count) > 0 && Number.isFinite(Date.parse(playStats[id]?.lastPlayedAt || '')))
              .sort((a, b)=>{
                const timeDifference = Date.parse(playStats[b].lastPlayedAt) - Date.parse(playStats[a].lastPlayedAt);
                return timeDifference || getGameNameForSort(a).localeCompare(getGameNameForSort(b), state.lang === 'pt' ? 'pt-BR' : 'en', { sensitivity:'base', numeric:true });
              });
            pageContent = renderGamesLibraryMarkup(recentGameIds, 'recently-played', 'games.library.emptyRecent');
          } else {
            pageContent = renderGamesHomeMarkup();
          }

          return `<div class="games-page-content" data-games-page-content="${query ? 'search' : state.games.page}">${pageContent}</div>`;
        },
        'dope-skate': () => {
          const prevView = state.games.view;
          state.games.view = 'dope-skate';
          try{
            return CONTENT.games(true);
          } finally {
            state.games.view = prevView;
          }
        },
        videos: () => `
          <div class="videos-shell">
            <div class="videos-header">
              <a class="btn bevel videos-link-btn" href="${VIDEO_CHANNEL_URL}" target="_blank" rel="noopener noreferrer" data-i18n="videos.channelLink">Watch on Youtube</a>
            </div>
            <div class="videos-list" id="videosList"></div>
          </div>
        `,
        poetry: () => {
          if(POEMS.length === 0){
            return `<p>${t('poetry.empty')}</p>`;
          }
          if(state.poetry.view === 'read' && state.poetry.currentId){
            const poem = getPoemById(state.poetry.currentId);
            if(!poem){
              state.poetry.view = 'list';
            } else {
              return `
                <div style="display:flex; gap:8px; align-items:center; margin-bottom:10px;">
                  <button class="btn bevel" type="button" data-poetry-action="back">${t('poetry.back')}</button>
                  <button class="btn bevel" type="button" data-poetry-action="toggleLang">${t('poetry.language')}</button>
                  <span class="kbd">${state.poetry.readLang.toUpperCase()}</span>
                </div>
                <h2>${escapeHTML(getPoemTitle(poem))}</h2>
                <div class="poem-body" style="white-space:pre-wrap">${escapeHTML(getPoemBody(poem, state.poetry.readLang))}</div>
              `;
            }
          }
          const grid = POEMS.map(poem => `
            <button class="poetry-item" type="button" data-poem-id="${poem.id}">
              <div class="pixel" style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
                ${getThemedIconHtml({ icon: 'file', id: poem.id, iconFile: './assets/themes/bliss98/icons/poetry2.png' }, getPoemTitle(poem), 40)}
              </div>
              <span>${escapeHTML(getPoemTitle(poem))}</span>
            </button>
          `).join('');
          return `
            <div class="poetry-grid">${grid}</div>
          `;
        },
        trash: () => {
          const items = Array.from(state.trash);
          if(items.length === 0){
            return `<div class="trash-empty-msg">${t('dialog.trash.empty')}</div>`;
          }
          const grid = items.map(id => {
            const app = APPS.find(a => a.id === id);
            const fsItem = getFsItem(id);
            const label = app ? getIconLabel(app) : (fsItem ? getFsItemLabel(fsItem) : id);
            const iconHtml = app
              ? getThemedIconHtml(app, label, 32)
              : (fsItem ? getFsIconHtml(fsItem, label, 32) : iconSVG('file', state.settings.theme));
            return `
                  <button class="trash-item" type="button" data-trash-id="${id}">
                <div class="pixel" style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;">${iconHtml}</div>
                <span>${escapeHTML(label)}</span>
              </button>
            `;
          }).join('');
          return `<div class="trash-grid">${grid}</div>`;
        },
        contact: () => `
          <div class="contact-list" style="display:flex; flex-direction:column; gap:8px;">
            <div><strong>${t('contact.label.instagramDIEV')}</strong> <a href="https://www.instagram.com/die.verson/" target="_blank" rel="noopener noreferrer">@die.verson</a></div>
            <div><strong>${t('contact.label.twitterDIEV')}</strong> <a href="https://x.com/DIE_VERSON" target="_blank" rel="noopener noreferrer">@die_verson</a></div>
            <div><strong>${t('contact.label.emailBusiness')}</strong> <a href="mailto:die.versonbusiness@gmail.com">die.versonbusiness@gmail.com</a></div>
            <div><strong>${t('contact.label.instagramBLISS')}</strong> <a href="https://www.instagram.com/blissworldweb/" target="_blank" rel="noopener noreferrer">@blissworldweb</a></div>
          </div>
          <div style="display:flex; justify-content:center; margin:10px 0 6px 0;">
            <img class="pixel" src="./assets/shared/animations/smilehue.gif" alt="smile hue gif" style="display:block; width:min(100%, 280px); height:auto;" loading="lazy" />
          </div>
        `,
        ical: () => renderICalApp(),
        diev: () => `
          <p class="tiny" data-i18n="diev.instagramTitle">${t('diev.instagramTitle')}</p>
          <div class="clothes-grid" id="dievInstagramGrid"></div>
          <div class="tiny clothes-status" id="dievInstagramStatus" data-i18n="diev.instagramLoading">${t('diev.instagramLoading')}</div>
        `,
        settings: () => {
          const profile = window.BlissUserProfile?.get?.() || {};
          const pictures = window.BlissUserProfile?.listPictures?.() || [];
          const resolvedPicture = window.BlissUserProfile?.resolvePicture?.(profile.profilePictureId) || pictures[0] || null;
          const initialPictureId = resolvedPicture?.id || '';
          const isBliss98Settings = state.settings.theme === 'bliss98';
          const isAquaSettings = state.settings.theme === 'blissos' && !!state.settings.blissosAqua;
          const isPlatinumSettings = state.settings.theme === 'blissos' && !state.settings.blissosAqua;
          const appearanceRootClass = isBliss98Settings ? 'bliss98-ui' : (isAquaSettings ? '' : 'platinum-ui');
          const appearanceButtonClass = isBliss98Settings ? 'b98-button' : (isAquaSettings ? 'aqua-ui-bevel' : 'pui-button pui-bevel-button');
          const appearanceToggleClass = isBliss98Settings ? 'b98-button b98-toggle' : (isAquaSettings ? 'aqua-ui-bevel' : 'pui-button pui-bevel-button pui-toggle');
          const appearanceCheckboxClass = isAquaSettings ? 'aqua-ui-checkbox' : 'pui-checkbox';
          const languageRootClass = isAquaSettings ? '' : isBliss98Settings ? 'bliss98-ui' : 'platinum-ui';
          const languageButtonClass = isAquaSettings ? 'aqua-ui-bevel' : isBliss98Settings ? 'b98-button' : 'pui-button pui-bevel-button';
          const pictureChoices = pictures.map(picture => `
            <button class="settings-user-picture-choice" type="button" role="radio" data-user-picture-id="${escapeHTML(picture.id)}" aria-checked="${String(picture.id === initialPictureId)}" aria-label="${escapeHTML(picture.name)}" title="${escapeHTML(picture.name)}" tabindex="${picture.id === initialPictureId ? '0' : '-1'}">
              <span class="settings-user-picture-choice-frame" data-picture-fit="${picture.presentation?.fit === 'cover' ? 'cover' : 'contain'}">${renderSettingsUserPicture(picture, 'settings-user-picture-choice-image')}</span>
              <span class="settings-user-picture-choice-name">${escapeHTML(picture.name)}</span>
            </button>
          `).join('');
          const buttonClass = isAquaSettings
            ? 'aqua-ui-bevel'
            : isPlatinumSettings
              ? 'pui-button pui-bevel-button'
              : 'b98-button';
          const settingsSelectionButtonClass = isAquaSettings
            ? 'aqua-ui-push settings-selection-button'
            : isPlatinumSettings
              ? 'pui-button pui-bevel-button pui-toggle settings-selection-button'
              : 'b98-button b98-toggle settings-selection-button';
          const settingsEraseButtonClass = isAquaSettings
            ? 'aqua-ui-push settings-erase-btn'
            : 'btn bevel settings-erase-btn';
          const settingsEraseAllButtonClass = `${settingsEraseButtonClass}${isAquaSettings ? '' : ' settings-erase-btn--all'}`;
          const settingsBooleanControlClass = isAquaSettings
            ? ''
            : isPlatinumSettings
              ? 'pui-button pui-toggle settings-boolean-toggle'
              : 'b98-button b98-toggle settings-boolean-toggle';
          const settingsBooleanControl = (attribute, titleKey, onKey, offKey) => {
            const isSwitch = isAquaSettings;
            const onStateKey = isSwitch ? 'settings.boolean.enabled' : onKey;
            const offStateKey = isSwitch ? 'settings.boolean.disabled' : offKey;
            const onFallback = isSwitch ? 'Enabled' : 'On';
            const offFallback = isSwitch ? 'Disabled' : 'Off';
            const controlValue = isSwitch ? 'switch' : 'toggle';
            const stateMarkup = `
              <span class="settings-boolean-state" aria-hidden="true">
                <span data-settings-state="on" data-i18n="${onStateKey}">${onFallback}</span>
                <span data-settings-state="off" data-i18n="${offStateKey}">${offFallback}</span>
              </span>`;
            if(isSwitch){
              return `<label class="check-fixture settings-boolean-switch">
                <input class="aqua-ui-switch" type="checkbox" role="switch" ${attribute}="${controlValue}" aria-checked="false" data-i18n-aria="${titleKey}" />
                ${stateMarkup}
              </label>`;
            }
            return `<button class="${settingsBooleanControlClass}" type="button" ${attribute}="${controlValue}" aria-pressed="false" data-i18n-aria="${titleKey}">${stateMarkup}</button>`;
          };
          const settingsSoundRangeClass = isBliss98Settings
            ? 'b98-range'
            : isPlatinumSettings
              ? 'pui-range-input'
              : 'aqua-ui-slider-horizontal';
          const platinumSettingsRangeThumb = `<svg viewBox="0 0 21 22" focusable="false" aria-hidden="true">
            <path class="pui-thumb-light" d="M 2.25 12 V 2.25 H 18.75"/>
            <path class="pui-thumb-dark" d="M 18.75 3.25 V 12 L 10.5 18.75"/>
            <rect class="pui-thumb-grip-light" x="7.125" y="4.5" width="1.25" height="7.5"/>
            <rect class="pui-thumb-grip-light" x="9.375" y="4.5" width="1.25" height="7.5"/>
            <rect class="pui-thumb-grip-light" x="11.625" y="4.5" width="1.25" height="7.5"/>
            <rect class="pui-thumb-grip-dark" x="8.125" y="5" width="1.25" height="7.5"/>
            <rect class="pui-thumb-grip-dark" x="10.375" y="5" width="1.25" height="7.5"/>
            <rect class="pui-thumb-grip-dark" x="12.625" y="5" width="1.25" height="7.5"/>
            <path class="pui-thumb-outline" d="M 0.625 0.625 H 20.375 V 13 L 10.5 21.375 L 0.625 13 Z"/>
          </svg>`;
          const platinumSettingsRangeMarkup = (input, className) => `<div class="pui-range-control ${className}"><div class="pui-range-track" aria-hidden="true"></div><span class="pui-range-thumb" aria-hidden="true">${platinumSettingsRangeThumb}</span>${input}</div>`;
          const settingsSoundRange = (name, labelId, value) => {
            const input = `<input class="${settingsSoundRangeClass}" type="range" min="0" max="100" step="1" value="${value}" data-sound-slider="${name}" aria-labelledby="${labelId}" />`;
            return isPlatinumSettings
              ? platinumSettingsRangeMarkup(input, 'settings-sound-range')
              : input;
          };
          const settingsDockRangeClass = isPlatinumSettings ? 'pui-range-input' : 'aqua-ui-slider-directional';
          const settingsDockRange = (name, labelId, value, id='') => {
            const input = `<input${id ? ` id="${id}"` : ''} class="${settingsDockRangeClass} settings-dock-slider" type="range" min="0" max="100" step="1" value="${value}" data-dock-slider="${name}" aria-labelledby="${labelId}" />`;
            return isPlatinumSettings
              ? platinumSettingsRangeMarkup(input, 'settings-dock-pui-range')
              : input;
          };
          const wallpaperNavButtonClass = isBliss98Settings
            ? 'b98-button b98-icon-button settings-wallpaper-nav'
            : isAquaSettings
              ? 'aqua-ui-bevel settings-wallpaper-nav'
              : 'pui-icon-button pui-nav-button settings-wallpaper-nav';
          const wallpaperNavIcon = direction => isPlatinumSettings
            ? `<span class="pui-nav-icon pui-nav-icon--${direction}" aria-hidden="true"></span>`
            : `<span aria-hidden="true">${direction === 'back' ? '‹' : '›'}</span>`;
          return `
          <div class="settings-shell">
            ${isBliss98Settings ? '<div class="settings-navigation-kit bliss98-ui">' : ''}
            <div class="settings-tabs${isBliss98Settings ? ' b98-tabs' : ''}" role="tablist" aria-label="Settings" data-i18n-aria="app.settings">
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="general" aria-controls="settingsPanel_general" data-i18n="settings.tab.general">General</button>
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" id="settingsTab_user" type="button" role="tab" data-tab="user" aria-controls="settingsPanel_user" data-i18n="settings.tab.user">User</button>
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="language" aria-controls="settingsPanel_language" data-i18n="settings.tab.language">Language</button>
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="appearance" aria-controls="settingsPanel_appearance" data-i18n="settings.tab.appearance">Appearance</button>
              ${isBlissOS() ? `<button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="dock" aria-controls="settingsPanel_dock" data-i18n="${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'settings.tab.controlStrip' : 'settings.tab.dock'}">${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'Control Strip' : 'Dock'}</button>` : ''}
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="system" aria-controls="settingsPanel_system" data-i18n="settings.tab.system">System</button>
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="sound" aria-controls="settingsPanel_sound" data-i18n="settings.tab.sound">Sounds</button>
              <button class="settings-tab${isBliss98Settings ? ' b98-tab' : ''}" type="button" role="tab" data-tab="performance" aria-controls="settingsPanel_performance" data-i18n="settings.tab.performance">Performance</button>
            </div>
            ${isBliss98Settings ? '</div>' : ''}
            <div class="settings-panels">
              <div class="settings-panel" role="tabpanel" data-tab="general" id="settingsPanel_general">
                <div class="settings-general">
                  <div class="settings-logo">
                    <img class="pixel" src="./assets/themes/bliss98/icons/computer.png" data-settings-icon="computer.png" width="48" height="48" alt="" />
                  </div>
                  <div class="settings-summary">
                    <strong data-i18n="settings.general.title">BlissOS</strong>
                    <div class="tiny" data-i18n="settings.general.desc">System properties and preferences for BlissOS.</div>
                    <div class="settings-block tiny">
                      <span data-i18n="settings.general.user">User:</span>
                      <strong data-user-profile-name="1">${state.user ? escapeHTML(state.user) : t('settings.general.guest')}</strong>
                    </div>
                    <div class="tiny">
                      <span data-i18n="settings.general.version">Version:</span>
                      <span data-i18n="dialog.version.body">${t('dialog.version.body')}</span>
                    </div>
                    <div class="settings-block tiny">
                      <div data-i18n="settings.general.registeredTo">Registered to:</div>
                      <strong data-i18n="settings.general.registeredName">A Bad Motherfucker</strong>
                      <div data-i18n="settings.general.registeredCode">616-FTP-420-333</div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="settings-panel" role="tabpanel" data-tab="user" id="settingsPanel_user" aria-labelledby="settingsTab_user">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/themes/bliss98/icons/user.png" data-settings-icon="user.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="settings.user.title">User</strong>
                    <div class="tiny" data-i18n="settings.user.desc">Update your local profile.</div>
                  </div>
                </div>
                <form class="settings-user-form ${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'platinum-ui' : ''}" data-user-settings-form novalidate>
                  <div class="settings-user-layout">
                    <div class="settings-user-sidebar">
                      <div class="settings-user-avatar-frame" role="img" aria-label="${escapeHTML(resolvedPicture?.name || '')}" data-picture-fit="${resolvedPicture?.presentation?.fit === 'cover' ? 'cover' : 'contain'}" data-user-current-frame="1">
                        ${renderSettingsUserPicture(resolvedPicture, 'settings-user-avatar')}
                      </div>
                      <button class="settings-user-change-picture ${buttonClass}" type="button" data-user-change-picture aria-expanded="false" aria-controls="settingsUserPictureGallery" data-i18n="settings.user.changePicture">Change Picture…</button>
                    </div>
                    <div class="settings-user-fields">
                      <label for="settingsUserFullName" data-i18n="settings.user.fullName">Full name</label>
                      <input class="settings-user-name" id="settingsUserFullName" name="displayName" type="text" maxlength="32" autocomplete="name" value="${escapeHTML(profile.displayName || '')}" aria-describedby="settingsUserError" data-user-name />
                      <div class="settings-user-error" id="settingsUserError" role="alert" aria-live="polite" data-user-error hidden></div>
                    </div>
                  </div>
                  <div class="settings-user-gallery" id="settingsUserPictureGallery" data-user-gallery role="radiogroup" aria-label="${escapeHTML(t('settings.user.galleryLabel'))}" data-i18n-aria="settings.user.galleryLabel" hidden>
                    ${pictureChoices}
                  </div>
                  <div class="settings-user-footer">
                    <button class="settings-user-apply ${buttonClass}" type="submit" data-i18n="settings.user.apply">Apply</button>
                  </div>
                  <div class="settings-user-status" role="status" aria-live="polite" data-user-status></div>
                </form>
              </div>
              <div class="settings-panel" role="tabpanel" data-tab="language" id="settingsPanel_language">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/themes/bliss98/icons/language.png" data-settings-icon="language.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="settings.languageTab">Language</strong>
                    <div class="tiny" data-i18n="settings.languageDesc">Choose your language for BlissOS.</div>
                  </div>
                </div>
                <div class="settings-actions settings-language-actions ${languageRootClass}">
                  <button class="${languageButtonClass} settings-language-choice" type="button" data-set-lang="en">${isPlatinumSettings ? '' : '<span class="kbd" style="margin-right:6px;">EN</span>'}<span data-i18n="settings.lang.en">English</span></button>
                  <button class="${languageButtonClass} settings-language-choice" type="button" data-set-lang="pt">${isPlatinumSettings ? '' : '<span class="kbd" style="margin-right:6px;">PT</span>'}<span data-i18n="settings.lang.pt">Português (BR)</span></button>
                </div>
              </div>
              <div class="settings-panel settings-appearance-kit ${appearanceRootClass}" role="tabpanel" data-tab="appearance" id="settingsPanel_appearance">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/themes/bliss98/icons/appearance.png" data-settings-icon="appearance.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="settings.appearanceTab">Appearance</strong>
                    <div class="tiny" data-i18n="settings.appearanceDesc">Customize how BlissOS looks.</div>
                  </div>
                </div>
                ${isBlissOS() ? `
                <div class="settings-block" id="settingsBlissosAccent">
                  <strong data-i18n="settings.blissosAccent.title">Accent Color</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.blissosAccent.desc">Choose this system’s accent color.</p>
                  <div class="settings-actions color-swatches">
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="multicolor">
                      <div class="color-circle multicolor"></div>
                      <span data-i18n="blissosAccent.multicolor">Multicolor</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="blue">
                      <div class="color-circle blue"></div>
                      <span data-i18n="blissosAccent.blue">Blue</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="teal">
                      <div class="color-circle teal"></div>
                      <span data-i18n="blissosAccent.teal">Teal</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="purple">
                      <div class="color-circle purple"></div>
                      <span data-i18n="blissosAccent.purple">Purple</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="pink">
                      <div class="color-circle pink"></div>
                      <span data-i18n="blissosAccent.pink">Pink</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="rose">
                      <div class="color-circle rose"></div>
                      <span data-i18n="blissosAccent.rose">Rose</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="red">
                      <div class="color-circle red"></div>
                      <span data-i18n="blissosAccent.red">Red</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="orange">
                      <div class="color-circle orange"></div>
                      <span data-i18n="blissosAccent.orange">Orange</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="yellow">
                      <div class="color-circle yellow"></div>
                      <span data-i18n="blissosAccent.yellow">Yellow</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="green">
                      <div class="color-circle green"></div>
                      <span data-i18n="blissosAccent.green">Green</span>
                    </button>
                    <button class="accent-swatch ${appearanceButtonClass}" type="button" aria-pressed="false" data-set-blissos-accent="graphite">
                      <div class="color-circle graphite"></div>
                      <span data-i18n="blissosAccent.graphite">Graphite</span>
                    </button>
                  </div>
                </div>                ` : ''}

                ${isBliss98() ? `
                <div class="settings-block" id="settingsThemes">
                  <strong data-i18n="settings.themes.title">Themes</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.themes.desc">Select a theme to change wallpaper, title color, and dark mode.</p>
                  <div class="theme-grid">
                    <button class="theme-thumb bevel" type="button" data-set-theme="default" data-theme-thumb="default">
                      <div class="theme-preview theme-preview-default">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body"></div>
                      </div>
                      <span data-i18n="theme.default">Default</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-set-theme="totvers" data-theme-thumb="totvers">
                      <div class="theme-preview theme-preview-totvers">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body"></div>
                      </div>
                      <span data-i18n="theme.totvers">Totvers</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-set-theme="matrix" data-theme-thumb="matrix">
                      <div class="theme-preview theme-preview-matrix">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body" style="background:linear-gradient(180deg, #000 0%, #0a1a0f 100%);"></div>
                      </div>
                      <span data-i18n="theme.matrix">Matrix</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-set-theme="xp98" data-theme-thumb="xp98">
                      <div class="theme-preview theme-preview-xp98">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body" style="background:url('./assets/shared/wallpapers/blissxp.png') center/cover no-repeat;"></div>
                      </div>
                      <span data-i18n="theme.xp98">XP98</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-set-theme="scarbliss" data-theme-thumb="scarbliss">
                      <div class="theme-preview theme-preview-scarbliss">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body" style="background:url('./assets/shared/wallpapers/scarbliss.png') center/cover no-repeat;"></div>
                      </div>
                      <span data-i18n="theme.scarbliss">ScarBliss</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-set-theme="diev" data-theme-thumb="diev">
                      <div class="theme-preview theme-preview-diev">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body" style="background:url('./assets/shared/wallpapers/clouds.png') center/cover no-repeat;"></div>
                      </div>
                      <span data-i18n="theme.diev">DIEV</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-set-theme="blank" data-theme-thumb="blank">
                      <div class="theme-preview theme-preview-blank">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body"></div>
                      </div>
                      <span data-i18n="theme.blank">Blank</span>
                    </button>
                    <button class="theme-thumb bevel" type="button" data-theme-custom="load" data-theme-thumb="custom">
                      <div class="theme-preview theme-preview-custom">
                        <div class="theme-preview-bar"></div>
                        <div class="theme-preview-body"></div>
                      </div>
                      <span data-theme-custom-label data-i18n="theme.custom">Custom</span>
                    </button>
                  </div>
                  <div style="display:flex; gap:8px; margin-top:8px; align-items:center; flex-wrap:wrap;">
                    <button class="btn bevel" type="button" data-theme-custom="save" data-i18n="theme.save">Save Custom</button>
                    <div class="tiny"><span data-i18n="settings.themes.current">Current theme:</span> <span data-theme-current></span></div>
                  </div>
                </div>
                ` : ''}
                ${isBliss98() ? `
                <div class="settings-block" id="settingsTitlebar">
                  <strong data-i18n="settings.titlebar.title">Window Title Color</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.titlebar.desc">Choose the color of the window title bars.</p>
                  <div class="settings-actions">
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="defaultBlue">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#000080,#1084d0);"></span>
                      <span data-i18n="titlebar.defaultBlue">Blue</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="pinkLight">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#f6a6cf,#e46aa9);"></span>
                      <span data-i18n="titlebar.pinkLight">Pink</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="purple">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#7b2cbf,#5a189a);"></span>
                      <span data-i18n="titlebar.purple">Purple</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="red">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#cc2f2f,#9a1f1f);"></span>
                      <span data-i18n="titlebar.red">Red</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="orange">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#f08a24,#d16002);"></span>
                      <span data-i18n="titlebar.orange">Orange</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="yellow">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#f2d53c,#d4b118);"></span>
                      <span data-i18n="titlebar.yellow">Yellow</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="green">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#2fa44f,#1f7f39);"></span>
                      <span data-i18n="titlebar.green">Green</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="graphite">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#6b6f78,#4f545d);"></span>
                      <span data-i18n="titlebar.graphite">Graphite</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="purpleDark">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#3a1c5a,#1b0f30);"></span>
                      <span data-i18n="titlebar.purpleDark">Dark Purple</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="offWhite">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#e6e6e6,#cfcfcf);"></span>
                      <span data-i18n="titlebar.offWhite">Off-white</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="greenDark">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#1b4a2a,#0e2e1a);"></span>
                      <span data-i18n="titlebar.greenDark">Dark Green</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="redDark">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#5a1a1a,#2f0b0b);"></span>
                      <span data-i18n="titlebar.redDark">Dark Red</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="scarbliss">
                      <span class="titlebar-swatch" style="background:radial-gradient(circle at 22% 32%, rgba(190,18,18,0.95) 0 3px, transparent 4px),radial-gradient(circle at 54% 68%, rgba(164,8,8,0.86) 0 2px, transparent 3px),radial-gradient(circle at 84% 26%, rgba(150,8,8,0.82) 0 2px, transparent 3px),linear-gradient(90deg,#090909,#000000);"></span>
                      <span data-i18n="titlebar.scarbliss">ScarBliss</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="blank">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#b6b6b6,#c9c9c9);"></span>
                      <span data-i18n="titlebar.blank">Blank</span>
                    </button>
                    <button class="btn bevel ${appearanceButtonClass}" type="button" data-set-titlebar="xpBlue">
                      <span class="titlebar-swatch" style="background:linear-gradient(90deg,#0a246a,#3a6ea5);"></span>
                      <span data-i18n="titlebar.xpBlue">XP Blue</span>
                    </button>
                  </div>
                </div>
                ` : ''}
                ${isBliss98() ? `
                <div class="settings-block" id="settingsBliss98Accent">
                  <strong data-i18n="settings.bliss98Accent.title">Accent Color</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.bliss98Accent.desc">Choose the highlight color for menus and selections.</p>
                  <div class="settings-accent98-grid">
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="classic">
                      <span class="accent98-square classic"></span>
                      <span data-i18n="bliss98Accent.classic">Classic Blue</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="teal">
                      <span class="accent98-square teal"></span>
                      <span data-i18n="bliss98Accent.teal">Teal</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="green">
                      <span class="accent98-square green"></span>
                      <span data-i18n="bliss98Accent.green">Green</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="purple">
                      <span class="accent98-square purple"></span>
                      <span data-i18n="bliss98Accent.purple">Purple</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="pink">
                      <span class="accent98-square pink"></span>
                      <span data-i18n="bliss98Accent.pink">Pink</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="rose">
                      <span class="accent98-square rose"></span>
                      <span data-i18n="bliss98Accent.rose">Rose</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="red">
                      <span class="accent98-square red"></span>
                      <span data-i18n="bliss98Accent.red">Red</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="orange">
                      <span class="accent98-square orange"></span>
                      <span data-i18n="bliss98Accent.orange">Orange</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="yellow">
                      <span class="accent98-square yellow"></span>
                      <span data-i18n="bliss98Accent.yellow">Yellow</span>
                    </button>
                    <button class="b98-button accent98-swatch" type="button" data-set-bliss98-accent="graphite">
                      <span class="accent98-square graphite"></span>
                      <span data-i18n="bliss98Accent.graphite">Graphite</span>
                    </button>
                  </div>
                </div>
                ` : ''}
                <div class="settings-block bliss98-only" id="settingsDarkMode">
                  <strong data-i18n="settings.darkMode.title">Dark Mode</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.darkMode.desc">Makes this system darker and easier on the eyes.</p>
                  <div class="settings-actions">
                    <button class="${appearanceToggleClass}" type="button" aria-pressed="${state.settings.darkMode ? 'true' : 'false'}" data-set-darkmode="on"><span data-i18n="settings.darkMode.on">On</span></button>
                    <button class="${appearanceToggleClass}" type="button" aria-pressed="${state.settings.darkMode ? 'false' : 'true'}" data-set-darkmode="off"><span data-i18n="settings.darkMode.off">Off</span></button>
                  </div>
                </div>
                <div class="settings-block blissos-only settings-appearance-quick" id="settingsBlissOSDarkMode">
                  <label class="settings-appearance-toggle settings-aqua-check">
                    <input class="${appearanceCheckboxClass}" type="checkbox" data-toggle-blissos-darkmode />
                    <span data-i18n="settings.darkMode.title">Dark Mode</span>
                  </label>
                </div>
                <div class="settings-block" id="settingsWallpaper">
                  <strong data-i18n="settings.wallpaperTab">Wallpaper</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.wallpaperDesc">Choose a wallpaper for your desktop.</p>
                  <div class="wallpaper-mode-picker">
                    <strong class="wallpaper-mode-label" data-i18n="wallpaper.displayMode">Display mode</strong>
                    <div class="wallpaper-mode-options" role="group" aria-label="Display mode" data-i18n-aria="wallpaper.displayMode">
                      <button class="${appearanceToggleClass}" type="button" aria-pressed="false" data-set-wallpaper-mode="fill" data-i18n="wallpaper.mode.fill">Fill</button>
                      <button class="${appearanceToggleClass}" type="button" aria-pressed="false" data-set-wallpaper-mode="blur" data-i18n="wallpaper.mode.blur">Blur</button>
                      <button class="${appearanceToggleClass}" type="button" aria-pressed="false" data-set-wallpaper-mode="color" data-i18n="wallpaper.mode.color">Solid color</button>
                    </div>
                  </div>
                  <div class="wallpaper-slider-shell${isPlatinumSettings ? ' wallpaper-slider-shell--platinum' : ''}" data-wallpaper-slider>
                    ${isPlatinumSettings ? '' : `<button class="${wallpaperNavButtonClass} wallpaper-nav" type="button" data-wallpaper-nav="-1" aria-label="Previous wallpapers" data-i18n-aria="aria.wallpaperPrevious">${wallpaperNavIcon('back')}</button>`}
                    <div class="wallpaper-strip-viewport bevel-in">
                      <div class="wallpaper-strip${isPlatinumSettings ? ' pui-scrollbox is-horizontal' : ''}" data-wallpaper-strip${isPlatinumSettings ? ' data-pui-scrollbars="horizontal" aria-label="Wallpaper" data-i18n-aria="settings.wallpaperTab"' : ''}>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="classic">
                          <span class="wallpaper-card-thumb" style="background:#008080;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.classic">Classic Teal</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="blissos">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/blissos.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.blissos">Bliss Platinum</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="bigcat">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/bigcat.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.bigcat">Big Cat</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="aqua">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/aqua.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.aqua">Aqua</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="bliss">
                          <span class="wallpaper-card-thumb" style="background:radial-gradient(circle at 20% 20%, #fff2c4 0%, #ffb77a 30%, #7fc7ff 65%, #1d5b9e 100%);"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.bliss">Sunrise</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="clouds">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/clouds.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.clouds">Clouds</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="galaxy">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/galaxy.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.galaxy">Galaxy</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="galaxy-blue">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/galaxy-blue.jpg') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.galaxyBlue">Galaxy Blue</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="diev">
                          <span class="wallpaper-card-thumb" style="background:repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 6px), repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 6px), linear-gradient(135deg, #0a2333, #114b6a);"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.diev">Grid</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="tot">
                          <span class="wallpaper-card-thumb" style="background:radial-gradient(circle at 20% 20%, #ffd1e6 0%, #ff9fcb 45%, #ff7fb7 100%);"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.tot">Tot (Pink)</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="matrix">
                          <span class="wallpaper-card-thumb" style="background:repeating-linear-gradient(90deg, rgba(0,255,90,0.6) 0 2px, transparent 2px 5px), linear-gradient(180deg, #000 0%, #0a1a0f 100%);"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.matrix">Matrix</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="blissxp">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/blissxp.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.blissxp">BlissXP</span>
                        </button>
                        <button class="btn bevel wallpaper-card" type="button" data-set-wallpaper="scarbliss">
                          <span class="wallpaper-card-thumb" style="background:url('./assets/shared/wallpapers/scarbliss.png') center/cover no-repeat;"></span>
                          <span class="wallpaper-card-label" data-i18n="wallpaper.scarbliss">ScarBliss</span>
                        </button>
                      </div>
                    </div>
                    ${isPlatinumSettings ? '' : `<button class="${wallpaperNavButtonClass} wallpaper-nav" type="button" data-wallpaper-nav="1" aria-label="Next wallpapers" data-i18n-aria="aria.wallpaperNext">${wallpaperNavIcon('forward')}</button>`}
                  </div>
                </div>
              </div>
              ${isBlissOS() ? `
              <div class="settings-panel" role="tabpanel" data-tab="dock" id="settingsPanel_dock">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/themes/blissos/icons/dock.png" data-settings-icon="dock.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'settings.tab.controlStrip' : 'settings.tab.dock'}">${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'Control Strip' : 'Dock'}</strong>
                    <div class="tiny" data-i18n="${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'settings.controlStrip.desc' : 'settings.dock.desc'}">${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? 'Adjust Control Strip size and opacity.' : 'Adjust Dock size, magnification, and visibility.'}</div>
                  </div>
                </div>
                ${state.settings.theme === 'blissos' && !state.settings.blissosAqua ? `
                <div class="settings-dock-layout">
                  <div class="settings-block settings-dock-block">
                    <div class="settings-dock-row">
                      <label id="settingsDockSizeLabel" class="settings-dock-label" for="settingsDockSize" data-i18n="settings.dock.size">Size:</label>
                      <span class="settings-dock-slider-wrap" data-dock-default-marker="true" style="--dock-default-pct:58%;">
                        ${settingsDockRange('size', 'settingsDockSizeLabel', getDockSizePercent(), 'settingsDockSize')}
                      </span>
                    </div>
                    <div class="settings-dock-scale tiny">
                      <span data-i18n="settings.dock.small">Small</span>
                      <span data-i18n="settings.dock.large">Large</span>
                    </div>
                  </div>
                  <div class="settings-block settings-dock-block">
                    <div class="settings-dock-row">
                      <label id="settingsDockOpacityLabel" class="settings-dock-label" for="settingsDockOpacity" data-i18n="settings.dock.opacity">Opacity:</label>
                      <span class="settings-dock-slider-wrap" data-dock-default-marker="false" style="--dock-default-pct:100%;">
                        ${settingsDockRange('opacity', 'settingsDockOpacityLabel', getDockOpacityPercent(), 'settingsDockOpacity')}
                      </span>
                    </div>
                    <div class="settings-dock-scale tiny">
                      <span data-i18n="settings.dock.min">Min</span>
                      <span data-i18n="settings.dock.max">Max</span>
                    </div>
                  </div>
                </div>
                ` : `
                <div class="settings-dock-layout">
                  <div class="settings-block settings-dock-block">
                    <div class="settings-dock-row">
                      <label id="settingsDockSizeLabel" class="settings-dock-label" for="settingsDockSize" data-i18n="settings.dock.size">Size:</label>
                      <span class="settings-dock-slider-wrap" data-dock-default-marker="true" style="--dock-default-pct:58%;">
                        ${settingsDockRange('size', 'settingsDockSizeLabel', getDockSizePercent(), 'settingsDockSize')}
                      </span>
                    </div>
                    <div class="settings-dock-scale tiny">
                      <span data-i18n="settings.dock.small">Small</span>
                      <span data-i18n="settings.dock.large">Large</span>
                    </div>
                  </div>
                  <div class="settings-block settings-dock-block">
                    <div class="settings-dock-row settings-dock-row-toggle">
                      <label class="settings-dock-check">
                        <input class="aqua-ui-checkbox" type="checkbox" data-dock-toggle="magnification" />
                        <span id="settingsDockMagnificationLabel" data-i18n="settings.dock.magnification">Magnification:</span>
                      </label>
                      <span class="settings-dock-slider-wrap" data-dock-default-marker="true" style="--dock-default-pct:60%;">
                        ${settingsDockRange('magnification', 'settingsDockMagnificationLabel', getDockMagnificationStrengthPercent())}
                      </span>
                    </div>
                    <div class="settings-dock-scale tiny">
                      <span data-i18n="settings.dock.min">Min</span>
                      <span data-i18n="settings.dock.max">Max</span>
                    </div>
                  </div>
                  <div class="settings-block settings-dock-block">
                    <div class="settings-dock-row">
                      <label id="settingsDockOpacityLabel" class="settings-dock-label" for="settingsDockOpacity" data-i18n="settings.dock.opacity">Opacity:</label>
                      <span class="settings-dock-slider-wrap" data-dock-default-marker="false" style="--dock-default-pct:100%;">
                        ${settingsDockRange('opacity', 'settingsDockOpacityLabel', getDockOpacityPercent(), 'settingsDockOpacity')}
                      </span>
                    </div>
                    <div class="settings-dock-scale tiny">
                      <span data-i18n="settings.dock.min">Min</span>
                      <span data-i18n="settings.dock.max">Max</span>
                    </div>
                  </div>
                  <div class="settings-block settings-dock-block settings-dock-autohide-block">
                    <label class="settings-dock-check settings-dock-autohide">
                      <input class="aqua-ui-checkbox" type="checkbox" data-dock-toggle="autohide" />
                      <span data-i18n="settings.dock.autohide">Automatically hide and show the Dock</span>
                    </label>
                  </div>
                </div>
                `}
              </div>
              ` : ''}
              <div class="settings-panel" role="tabpanel" data-tab="sound" id="settingsPanel_sound">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/themes/bliss98/icons/sound.png" data-settings-icon="Sound.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="settings.soundTab">Sounds</strong>
                    <div class="tiny" data-i18n="settings.soundDesc">Control music and system volume levels.</div>
                  </div>
                </div>
                <div class="settings-block">
                  <strong id="settingsSoundMasterLabel" data-i18n="settings.sound.master">Master Volume</strong>
                  <div style="display:flex; align-items:center; gap:10px; margin-top:6px;">
                    ${settingsSoundRange('master', 'settingsSoundMasterLabel', Math.round((state.settings.masterVolume ?? 0.8) * 100))}
                    <span class="tiny" data-sound-value="master">80%</span>
                  </div>
                </div>
                <div class="settings-block">
                  <strong id="settingsSoundMusicLabel" data-i18n="settings.sound.music">Music</strong>
                  <div style="display:flex; align-items:center; gap:10px; margin-top:6px;">
                    ${settingsSoundRange('music', 'settingsSoundMusicLabel', Math.round(getMusicVolume() * 100))}
                    <span class="tiny" data-sound-value="music">10%</span>
                  </div>
                </div>
                <div class="settings-block">
                  <strong id="settingsSoundSystemLabel" data-i18n="settings.sound.system">System Sounds</strong>
                  <div style="display:flex; align-items:center; gap:10px; margin-top:6px;">
                    ${settingsSoundRange('system', 'settingsSoundSystemLabel', Math.round((state.settings.systemVolume ?? 0.8) * 100))}
                    <span class="tiny" data-sound-value="system">80%</span>
                    ${settingsBooleanControl('data-toggle-system-sounds', 'settings.sound.system', 'settings.sound.toggleOn', 'settings.sound.toggleOff')}
                  </div>
                </div>
              </div>
              <div class="settings-panel" role="tabpanel" data-tab="system" id="settingsPanel_system">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/themes/bliss98/icons/system.png" data-settings-icon="system.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="settings.systemTab">System</strong>
                    <div class="tiny" data-i18n="settings.systemDesc">System clock and visual effects.</div>
                  </div>
                </div>
                <div class="settings-block" id="settingsOsTheme">
                  <strong data-i18n="settings.osTheme.title">Choose your system</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.osTheme.desc">Switch between the three BLISS systems.</p>
                  <div class="settings-actions">
                    <button class="${settingsSelectionButtonClass}" type="button" data-set-os-theme="bliss98" aria-pressed="false" data-i18n="settings.osTheme.bliss98">Bliss98</button>
                    <button class="${settingsSelectionButtonClass}" type="button" data-set-os-theme="blissos" aria-pressed="false" data-i18n="settings.osTheme.blissos">Bliss Platinum</button>
                    <button class="${settingsSelectionButtonClass}" type="button" data-set-os-theme="blissaqua" aria-pressed="false" data-i18n="settings.osTheme.blissaqua">Bliss X</button>
                  </div>
                </div>
                <div class="settings-block" id="settingsFullscreen">
                  <strong data-i18n="settings.fullscreen.title">Fullscreen</strong>
                  <div class="settings-actions">
                    ${settingsBooleanControl('data-set-fullscreen', 'settings.fullscreen.title', 'settings.fullscreen.on', 'settings.fullscreen.off')}
                  </div>
                </div>
                <div class="settings-block" id="settingsClock">
                  <strong data-i18n="settings.clock.title">Clock Format</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.clock.desc">Choose 24-hour or 12-hour time.</p>
                  <div class="settings-actions">
                    <button class="${settingsSelectionButtonClass}" type="button" data-set-clock="24" aria-pressed="false" data-i18n="settings.clock.24">24-hour</button>
                    <button class="${settingsSelectionButtonClass}" type="button" data-set-clock="12" aria-pressed="false" data-i18n="settings.clock.12">12-hour</button>
                  </div>
                </div>
                <div class="settings-block" id="settingsRetro">
                  <strong data-i18n="settings.retro.title">Glow</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.retro.desc">Add glow to windows and icons.</p>
                  <div class="settings-actions">
                    ${settingsBooleanControl('data-set-retro', 'settings.retro.title', 'settings.retro.on', 'settings.retro.off')}
                  </div>
                </div>
                <div class="settings-block">
                  <strong data-i18n="settings.scanlinesTab">Scanlines</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.scanlinesDesc">Add scanline effect to the display.</p>
                  <div class="settings-actions">
                    ${settingsBooleanControl('data-set-scanlines', 'settings.scanlinesTab', 'settings.scanlines.on', 'settings.scanlines.off')}
                  </div>
                </div>
                <div class="settings-block" id="settingsOldCrt">
                  <strong data-i18n="settings.oldcrt.title">Old CRT Effect</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.oldcrt.desc">Add CRT curvature, phosphor texture, and screen sweep.</p>
                  <div class="settings-actions">
                    ${settingsBooleanControl('data-set-oldcrt', 'settings.oldcrt.title', 'settings.oldcrt.on', 'settings.oldcrt.off')}
                  </div>
                </div>
                <div class="settings-block settings-erase-zone" id="settingsErase">
                  <strong data-i18n="settings.erase.title">Erase</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.erase.desc">Reset settings or return BLISS to a clean first-run state.</p>
                  <div class="settings-actions settings-erase-actions">
                    ${isBliss98Settings ? `<button class="${buttonClass} settings-erase-btn settings-menu-reset" type="button" data-menu-action="settings:reset" data-i18n="menu.settings.reset">Reset to default</button>` : ''}
                    <button class="${settingsEraseButtonClass}" type="button" data-system-erase="settings" data-i18n="settings.erase.settings">Erase all settings</button>
                    <button class="${settingsEraseAllButtonClass}" type="button" data-system-erase="content" data-i18n="settings.erase.content">Erase all content and settings</button>
                  </div>
                </div>
              </div>
              <div class="settings-panel" role="tabpanel" data-tab="performance" id="settingsPanel_performance">
                <div class="settings-panel-header">
                  <div class="settings-panel-icon">
                    <img class="pixel" src="./assets/shared/icons/performance.png" data-settings-icon="performance.png" width="48" height="48" alt="" />
                  </div>
                  <div>
                    <strong data-i18n="settings.animationsTab">Animations</strong>
                    <div class="tiny" data-i18n="settings.animationsDesc">Toggle window animations.</div>
                  </div>
                </div>
                <div class="settings-actions">
                  ${settingsBooleanControl('data-set-animations', 'settings.animationsTab', 'settings.animations.on', 'settings.animations.off')}
                </div>
                <div class="settings-block" id="settingsAppOpenAnim">
                  <strong data-i18n="settings.appOpenAnim.title">App open animation</strong>
                  <p style="margin:6px 0 10px 0;" data-i18n="settings.appOpenAnim.desc">Animate a dotted selection box from the icon to the window.</p>
                  <div class="settings-actions">
                    ${settingsBooleanControl('data-set-appopenanim', 'settings.appOpenAnim.title', 'settings.appOpenAnim.on', 'settings.appOpenAnim.off')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
        },
      };


function getEffectiveClock24(){
  // On mobile we always show 24h time to keep the menubar compact (setting remains for desktop).
  return state.isMobile ? true : state.settings.clock24;
}

function getDisplayTime(){
  const d = new Date();
  const mm = String(d.getMinutes()).padStart(2,'0');
  if(getEffectiveClock24()){
    const hh = String(d.getHours()).padStart(2,'0');
    return `${hh}:${mm}`;
  }
  const raw = d.getHours();
  const h = raw % 12 || 12;
  const suffix = raw >= 12 ? 'PM' : 'AM';
  return `${h}:${mm} ${suffix}`;
}
      function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }
