'use strict';

let router ;
let app ;
let wd = new WikiData() ;
let games = {} ;
let user_settings = { language:[] , loaded:false } ;
let game_path = '/wikidata-game/distributed' ;
let api_url = game_path+'/api.php' ;

function load_user_settings() {
    if ( typeof widar == 'undefined' ) {
        return setTimeout ( load_user_settings , 100 ) ;
    }
    widar.tool_hashtag = 'distributed-game' ;
    if ( !widar.loaded ) {
        return setTimeout ( load_user_settings , 100 ) ;
    }
    if ( widar.is_logged_in ) {
        $.get ( api_url , {
            action:'get_user_settings',
            user:widar.getUserName()
        } , function ( d ) {
            user_settings = d.user_settings ;
            user_settings.loaded = true ;
        } );
    } else {
        user_settings = { languages:['en'] , loaded:true } ;
    }

}

$(document).ready ( function () {
    vue_components.toolname = 'wikidata_games' ;
//    vue_components.components_base_url = 'https://tools.wmflabs.org/magnustools/resources/vue/' ; // For testing; turn off to use tools-static
    Promise.all ( [
        vue_components.loadComponents ( ['widar','wd-date','wd-link','tool-translate','tool-navbar','commons-thumbnail','autodesc',
            'vue_components/mixins.html',
            'vue_components/main_page.html',
            'vue_components/game.html',
            'vue_components/game_entry.html',
            'vue_components/game_tile.html',
            "vue_components/tile_section_item.html",
            "vue_components/tile_section_wikipage.html",
            "vue_components/tile_section_files.html",
            "vue_components/wiki_preview.html",
            'vue_components/map_preview.html',
            'vue_components/controls.html',
            ] ) ,
        new Promise(function(resolve, reject) {
            $.get ( game_path+'/games.json' , function ( d ) {
                games = d ;
                //console.log(JSON.parse(JSON.stringify(games)));
                resolve() ;
            } , 'json' ) ;
        } )
    ] ) .then ( () => {
        wd_link_wd = wd ;
        load_user_settings() ;

        $(window).keypress ( function (e) {
            if ( typeof e.key == 'undefined' ) e.key = String.fromCharCode ( e.charCode ? e.charCode : e.keyCode ? e.keyCode : 0 ) ;
            $('#control_button_'+e.key).click();
        } ) ;

        const routes = [
            { path: '/', component: MainPage , props:true },
            { path: '/game/:game_id', component: Game , props:true },
            { path: '/game/:game_id/:initial_options', component: Game , props:true },
        ] ;
        router = new VueRouter({routes}) ;
        app = new Vue ( { router } ) .$mount('#app') ;
    } ) ;
} ) ;
