var wikidata_distributed_game = {

	thumbsize : 120 ,
	precache_games : 5 ,

	fallback_lang : 'en' ,
	running : 0 ,
	games : {} ,
	serial : 0 ,
	vertical : false ,
	widar : {} ,
	wd : {} ,
	autodesc_cache : {} ,

	init : function () {
		var me = this ;
		me.lang = me.fallback_lang ;
		
		me.wd = new WikiData ;
		
		me.vertical = (window.innerHeight > window.innerWidth) ;
		$('a.navbar-brand').click ( function () {
			me.showGames() ;
			return false ;
		} ) ;


		function fin () {
			if ( me.isRunning(-1) ) return ;

			var h = '' ;
			if ( me.widar.isLoggedIn() ) {
				h = me.widar.getUserName() ;
			} else {
				h = me.widar.getLoginLink('Log in') ;
			}
			$('#widar').html(h).show() ;

			
			var v = me.getUrlVars() ;
			if ( typeof v.game != 'undefined' ) me.startGame ( v.game*1 ) ;
			else me.showGames() ;
		}

		me.isRunning(1);
		me.widar = new WiDaR ( fin ) ;
		me.loadGames ( fin ) ;
	} ,
	
	isRunning : function ( diff ) {
		var me = this ;
		if ( typeof diff != 'undefined' ) {
			me.running += diff ;
			if ( me.running > 0 ) $('#spinning').show() ;
			else $('#spinning').hide() ;
		}
		return me.running > 0 ;
	} ,

	getUrlVars : function () {
		var vars = {} ;
		var hashes = window.location.href.slice(window.location.href.indexOf('#') + 1).split('&');
		$.each ( hashes , function ( i , j ) {
			var hash = j.split('=');
			hash[1] += '' ;
			vars[hash[0]] = decodeURI(hash[1]).replace(/_/g,' ');
		} ) ;
//		console.log ( vars ) ;
		return vars;
	} ,

	escapeAttribute : function ( s ) {
		if ( typeof s == 'undefined' ) s = '' ;
		return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;').replace(/\//g,'&#x2F;') ;
	} ,
	
	t : function ( o ) {
		var me = this ;
		if ( typeof o == 'undefined' ) return 'No object passed' ;
		if ( typeof o[me.lang] != 'undefined' ) return o[me.lang] ;
		if ( typeof o[me.fallback_lang] != 'undefined' ) return o[me.fallback_lang] ;
		return "<i>No suitable translation found</i>" ;
	} ,
	
	toText : function ( s ) {
		var tmp = document.createElement("DIV");
		tmp.innerHTML = s;
		var ret = tmp.textContent || tmp.innerText || "";
		ret = ret.replace ( /\n/g , '<br/>' ) ;
		return ret ;
	} ,
	
	prepGames : function () {
		var me = this ;
		$.each ( me.games , function ( k , v ) {
			me.games[k].cache = [] ;
		} ) ;
	} ,
	
	loadGames : function ( callback ) {
		var me = this ;
		me.isRunning(1);
		$.get ( './games.json' , function ( d ) {
			me.games = d ;
			me.prepGames() ;
			callback() ;
		} , 'json' ) ;
	} ,
	
	renderGameEntry : function ( g ) {
		var me = this ;
		var h = '' ;
		h += "<div class='row game_entry' gameid='"+g.id+"'>" ;
		h += "<div class='col-xs-4 col-md-2'>" ;
		h += "<div class='wraptocenter' style='text-align:center;height:"+me.thumbsize+"px'><span></span>" ;
		if ( typeof g.icon != 'undefined' ) h += "<img class='img-responsive' src='" + me.escapeAttribute(g.icon) + "' />" ;
		h += "</div>" ;
		h += "</div>" ;
		h += "<div class='col-xs-8 col-md-10'>" ;
		h += "<h3>" + me.toText ( me.t ( g.label ) ) + "</h3>" ;
		h += "<div>" + me.toText ( me.t ( g.description ) ) + "</div>" ;
		h += "</div>" ;
		h += "</div>" ;
		return h ;
	} ,
	
	renderMessageBar : function ( msg ) {
		if ( typeof msg == 'undefined' ) return '' ;
		var me = this ;
		var h = '' ;
		h += '<div class="alert alert-'+msg['class']+' alert-dismissible" role="alert">' ;
		h += '<button type="button" class="close" data-dismiss="alert" aria-label="Close"><span aria-hidden="true">&times;</span></button>' ;
		h += msg.msg ;
		h += '</div>' ;
		return h ;
	} ,
	
	showGames : function ( msg ) {
		var me = this ;
		window.location.hash = '' ;
		var h = '' ;
		h += me.renderMessageBar ( msg ) ;
		h += '<div class="panel panel-default">' ;
		h += '<div class="panel-heading">Available games</div>' ;
		h += '<div class="panel-body"><p>This is a list of available games. Games are loaded from different sources, and you can <a href="#" id="add_new_game">add your own!</a></p></div>' ;
		h += ' <ul class="list-group" id="game_list"></ul>' ;
		h += '</div>' ;
		$('#main').html(h) ;
		$('#add_new_game').click ( function () { me.addNewGame() } ) ;
		$.each ( me.games , function ( k , v ) {
			$('#game_list').append ( '<li class="list-group-item">' + me.renderGameEntry ( v ) + '</li>' ) ;
		} ) ;
		$('div.game_entry').css({cursor:'pointer'}).click ( function () { me.startGame ( $(this).attr('gameid')*1 ) ; return false } ) ;
	} ,
	
	sanitizeQ : function ( q ) {
		return 'Q' + (''+q).replace(/\D/g,'') ;
	} ,
	
	controlClick : function ( event ) {
		var me = this ;

		if ( event.o.decision == 'skip' ) {
			return me.nextTile() ;
		}
		
		var g = me.current_game ;
		var name_of_the_game = me.toText ( me.t ( g.label ) ) ;
		
		var actions = event.o.api_action||[] ;
		if ( typeof actions.length == 'undefined' ) actions = [ actions ] ; // Single action => array
		var api_actions_j = JSON.stringify ( actions ) ; // For later
		
		function fin () {
			if ( me.isRunning(-1) ) return ;
		}
		
		// Log action in game central
		me.isRunning(1);
		$.get ( './api.php' , {
			action:'log_action',
			user:me.widar.getUserName(),
			game:g.id,
			tile:event.tile.id,
			decision:event.o.decision,
			api_action:api_actions_j
		} , function ( d ) {
//			console.log ( "GAME CENTRAL" , d ) ;
		} , 'json' ) . always ( function () { fin() } ) ;
		
		// Feedback to game
		me.isRunning(1);
		$.getJSON ( me.getBaseAPI(g) , {
			action:'log_action',
			user:me.widar.getUserName(),
			tile:event.tile.id,
			decision:event.o.decision
		} , function ( d ) {
//			console.log ( "DISTRIBUTED GAME" , d ) ;
		} ) . always ( function () { fin() } ) ;
		
		// Do Wikidata editing
		function do_action ( response ) {
			if ( typeof response != 'undefined' && response.error != 'OK' ) {
				console.log ( "API ERROR" , response ) ;
			}
			if ( actions.length == 0 ) return fin() ;
			var action = actions[0] ;
			actions.shift() ;
			action.summary = "The Distributed Game #" + g.id + ": " + name_of_the_game ;
			me.widar.genericAction ( action , do_action ) ;
		}
		me.isRunning(1);
		do_action() ;

		me.nextTile() ;
	} ,
	
	getBaseAPI : function ( g ) {
		if ( g.api.match(/\?/) ) return g.api+'&callback=?' ;
		return g.api+'?callback=?' ;
	} ,
	
	appendGame : function ( tile ) {
		var me = this ;
		var h = '' ;
		
		h += "<div class='tile row' id='tile_"+tile.secnum+"'>" ;
		
		// Sections
		$.each ( tile.sections , function ( section_number , sec ) {
			h += "<div class='col-md-12 section'>" ;
			if ( sec.type == 'item' ) {
				var q = me.sanitizeQ ( sec.q ) ;
				h += "<div class='item_preview' q='" + q + "'>" ;
				h += "<div class='item_label'>" + q + "...</div>" ;
				h += "<div class='item_options'></div>" ;
				h += "<div class='item_description clearfix'></div>" ;
				h += "</div>" ;
			} else if ( sec.type == 'text' ) {
				if ( typeof sec.title != 'undefined' ) {
					h += "<div class='sec_text_title'>" ;
					if ( typeof sec.url != 'undefined' ) h += "<a target='_blank' class='external' href='" + me.escapeAttribute(sec.url) + "'>" + me.toText(sec.title) + "</a>" ;
					else h += me.toText(sec.title) ;
					h += "</div>" ;
				}
				h += "<div class='sec_text'>" + me.toText ( sec.text||'' ) + "</div>" ;
			} else if ( sec.type == 'wikipage' ) {
				var m = sec.wiki.match ( /^(.+)wiki$/ ) ;
				if ( m == null ) console.log ( sec.wiki ) ;
				var l = m[1] ;
				var url = 'https://' + l + '.wikipedia.org/wiki/' + encodeURIComponent(sec.title.replace(/ /g,'_')) ;
				h += "<div class='sec_text_title'>" ;
				h += "<a target='_blank' class='external' href='" + me.escapeAttribute(url) + "'>" + me.toText(sec.title) + "</a>" ;
				h += " <small>[" + me.toText(sec.wiki) + "]</small>" ;
				h += "</div>" ;
				h += "<div class='wikipage_text' lang='"+me.escapeAttribute(l)+"' title='"+me.escapeAttribute(sec.title)+"'><i>Loading...</i></div>" ;
			} else {
				console.log ( "Unknown section type" , sec ) ;
			}
			h += "</div>" ;
		} ) ;

		// Controls
		var control_actions = [] ;
		var type2class = { green:'btn-success' , white:'btn-default' , blue:'btn-primary' , yellow:'btn-warning' } ;
		h += "<div class='col-md-12 control_box'><div class='row'>" ;
		if ( me.widar.isLoggedIn() ) {
			$.each ( tile.controls , function ( section_number , sec ) {
				h += "<div class='col-md-12 control'>" ;
				if ( sec.type == 'buttons' ) {
					h += "<div style='text-align:center'>" ;
					h += "<div class='btn-group' role='group' aria-label='...'>" ;
					$.each ( (sec.entries||[]) , function ( k , v ) {
						var control_id = 'control_' + me.serial ;
						me.serial++ ;
						h += "<button id='" + control_id + "' type='button' class='btn btn-lg" ;
						if ( typeof type2class[v.type||''] != 'undefined' ) h += ' ' + type2class[v.type] ;
						h += "'>" + v.label + "</button>" ;
						control_actions.push ( { id:control_id , tile:tile , o:v } ) ;
					} ) ;
					h += "</div>" ;
					h += "</div>" ;
				}
				h += "</div>" ;
			} ) ;
		} else {
			h += "<div class='col-md-12 control' style='text-align:center;font-size:14pt'>" ;
			h += "You need to " + me.widar.getLoginLink('log in') + " to play this game!" ;
			h += "</div>" ;
		}
		h += "</div></div>" ;

		h += "</div>" ;
		
		$('#tiles').append ( h ) ;


		
		// Post-coital cleanup

		$.each ( control_actions , function ( k , v ) {
			$('#'+v.id).click ( function () {
				me.controlClick ( v ) ;
			} ) ;
		} ) ;
		
		$('#tile_'+tile.secnum+' div.wikipage_text').each ( function () {
			var o = $(this) ;
			var lang = o.attr('lang') ;
			var title = o.attr('title') ;
			me.loadWikiIntro ( lang , title , function ( desc ) { o.html ( desc ) ; } ) ;
		} ) ;
		
		$('#tile_'+tile.secnum+' div.item_preview').each ( function () {
			var o = $(this) ;
			var q = o.attr('q') ;
			
			// Language options
			me.wd.getItemBatch ( [q] , function () {
				var i = me.wd.getItem(q) ;
				if ( typeof i == 'undefined' ) return ;
				var links = [] ;
				links.push ( { lang:'auto' , label:'Auto' } ) ;
				var sitelinks = i.getWikiLinks() ;
				$.each ( sitelinks , function ( wiki , v ) {
					var m = wiki.match ( /^(.+)wiki$/ ) ;
					if ( m == null ) return ;
					var l = m[1] ;
					links.push ( { lang:l , label:l , page:v.title } ) ;
				} ) ;
				var h = '' ;
				$.each ( links , function ( k , v ) {
					if ( k > 0 ) h += ' | ' ;
					h += "<a href='#' class='itemoption'" ;
					h += " lang='" + v.lang + "'" ;
					h += " title='" + me.escapeAttribute(v.page) + "'" ;
					h += ">" + v.label + "</a>" ;
				} ) ;
				o.find('div.item_options').html ( h ) ;
				o.find('div.item_options a.itemoption').click ( me.clickItemOption ) ;
			} ) ;
			
			// Automatic description
			$.get ( '/autodesc/?q='+q+'&lang='+me.lang+'&mode=long&links=text&format=json&media=1&thumb=120' , function ( d ) {
				var desc = d.result ;
				if ( desc.match(/Cannot auto/) && d.manual_description != '' ) desc = d.manual_description ;
				
				if ( typeof d.media != 'undefined' && typeof d.media.image != 'undefined' ) {
					var image = d.media.image[0] ;
					if ( typeof d.thumbnails != 'undefined' && typeof d.thumbnails[image] != 'undefined' ) {
						var i = d.thumbnails[image] ;
						var h = "<div class='item_thumb'>" ;
						h += "<a href='" + me.escapeAttribute(i.descriptionurl) + "'>" ;
						h += "<img src='" + me.escapeAttribute(i.thumburl) + "' /></a></div>\n" ;
						desc = h + desc ;
					}
				}
				
				me.autodesc_cache[q] = desc ;
				o.find('div.item_label').html ( "<b>" + me.toText ( d.label ) + "</b><span class='pull-right'>[<a href='//www.wikidata.org/wiki/" + q + "'>" + q + "</a>]</span>" ) ;
				o.find('div.item_description').html ( desc ) ;
				
				o.find('a').each ( function () {
					var o = $(this) ;
					o.attr ( 'target' , '_blank' ) ;
				} ) ;
				
			} , 'json' ) .fail ( function () {
				o.find('div.item_label').html ( "<b>" + q + "</b><span class='pull-right'>[<a target='_blank' href='//www.wikidata.org/wiki/" + q + "'>" + q + "</a>]</span>" ) ;
				o.find('div.item_description').html ( "<i>Automatic description failed. Maybe item does not exist?</i>" ) ;
			} ) ;
		} ) ;
	} ,
	
	loadWikiIntro : function ( lang , title , callback ) {
		var server = lang + '.wikipedia.org' ;
		$.getJSON ( '//'+server+'/w/api.php?callback=?' , {
			action:'query',
			prop:'extracts',
			exchars:1000,
//			explaintext:1,
			titles:title ,
			format:'json'
		} , function ( d ) {
			$.each ( ((d.query||{}).pages||{}) , function ( k , v ) {
				var t = v.extract.split ( "\n" ) ;
				t[t.length-1] = t[t.length-1].replace ( /...\s*$/m , '' ) ;
				v.extract = $.trim ( t.join ( "\n" ) ) ;
				callback ( v.extract ) ;
			} ) ;
		} ) ;
	} ,
	
	clickItemOption : function () {
		var me = wikidata_distributed_game ;
		var o = $(this) ;
		var p = $(o.parents('div.item_preview').get(0)) ;
		var lang = o.attr('lang') ;
		var title = o.attr('title') ;
		var q = p.attr('q') ;
		
		
		if ( lang == 'auto' ) {
			var desc = me.autodesc_cache[q] ;
			p.find('div.item_description').html ( desc ) ;
		} else {
			me.loadWikiIntro ( lang , title , function ( desc ) {
				p.find('div.item_description').html ( desc ) ;
			} ) ;
		}
		
		return false ;
	} ,
	
	showCurrentGame : function () {
		var me = this ;
		var g = me.current_game ;
		
		$.each ( g.cache , function ( num , tile ) {
			if ( tile.visible ) return ;
			tile.secnum = me.serial++ ;
			me.appendGame ( tile ) ;
			tile.visible = true ;
		} ) ;
		
		if ( me.vertical ) $('div.control_box').addClass ( 'control_box_vertical' ) ;
		$('#tiles div.tile:first-child div.control_box').show() ; // Show controls for top tile
	} ,
	
	nextTile : function () {
		var me = this ;
		var g = me.current_game ;
		if ( g.cache.length > 0 ) g.cache.shift() ;
		$('div.tile:first').animate({height:'toggle',opacity:0.25},500,'swing',function(){
			$('div.tile:first').remove() ;
			me.updateCurrentGame() ;
		})
	} ,
	
	startGame : function ( id ) {
		var me = this ;
		var g = me.games[''+id] ;
		if ( typeof g == 'undefined' ) {
			return me.showGames ( { 'class':'danger',msg:"The game you tried to play does not exists, or is deactivated. Please try another one!"} ) ;
		}
		me.current_game = g ;
		window.location.hash = 'game='+id ;
		
		var h = '' ;
		h += "<div class='row lead'><div class='col-md-12'><div class='game_title'>" + me.toText ( me.t ( g.label ) ) + "</div>" ;
		h += "<div class='game_description'>" + me.toText ( me.t ( g.description ) ) + "</div>" ;
		h += "</div></div>" ;
		h += "<div id='tiles' class='row'></div>" ;
		$('#main').html ( h ) ;
		
		$.each ( g.cache , function ( k , v ) { v.visible = false } ) ;
		
		me.updateCurrentGame() ;
	} ,
	
	updateCurrentGame : function () {
		var me = this ;
		var g = me.current_game ;
		if ( g.cache.length < me.precache_games ) {
			me.isRunning(1);
			$.getJSON ( me.getBaseAPI(g) , {
				action:'tiles' ,
				num:(me.precache_games-g.cache.length) ,
				lang:me.lang
			} , function ( d ) {
				$.each ( d , function ( dummy , tile ) {
					g.cache.push ( tile ) 
				} ) ;
			} ) .always ( function () {
				me.isRunning(-1) ;
				me.showCurrentGame() ;
			} ) ;
		}
		me.showCurrentGame() ;
	} ,
	
	addNewGame : function () {
		return false ;
	} ,
	
	
	
	fin : ''
} ;


$(document).ready ( function () {
	wikidata_distributed_game.init() ;
} ) ;