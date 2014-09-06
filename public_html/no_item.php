<?PHP

ini_set('memory_limit','200M');
set_time_limit ( 30 ) ; // Seconds

require_once ( 'php/common.php' ) ;

$db = openToolDB ( 'merge_candidates' , 'p:tools-db' ) ;
$dbwd = openDB ( 'wikidata' , 'wikidata' ) ;

$site = $db->real_escape_string ( get_request ( 'site' , 'enwiki' ) ) ;
$size = 10 ;

preg_match ( '/^(.+?)(wik.+)$/' , $site , $site2 ) ;
$language = $site2[1] ;
$project = $site2[2] ;
if ( $project == 'wiki' ) $project = 'wikipedia' ;

print get_common_header ( '' , 'Articles without item' ) ;

$sites = array ( 'dewiki','enwiki','eowiki','eswiki','frwiki','itwiki','nlwiki' ) ;

print "<form method='get' class='form form-inline inline-form'>" ;
foreach ( $sites AS $k => $s ) {
	if ( $k > 0 ) print " | " ;
	print "<label><input type='radio' name='site' value='$s'" ;
	if ( $s == $site ) print " checked" ;
	print "> $s</label>" ;
}
print " <input type='submit' value='Do it!' class='btn btn-primary' />" ;
print "</form>" ;

$articles = array() ;
$r = rand() / getrandmax() ;
//$r = 0.468644 ; // TESTING
$sql = "SELECT * FROM potential_new_pages USE INDEX (site_2) WHERE status is null and site='$site' and random >= $r ORDER BY random LIMIT " . ($size*3) ;
if(!$result = $db->query($sql)) die('1 There was an error running the query [' . $db->error . '] '.$sql);
while($o = $result->fetch_object()) {
	$articles[$dbwd->real_escape_string($o->page)] = $o ;
}


$sql = "SELECT * FROM wb_items_per_site WHERE ips_site_id='$site' AND ips_site_page IN ('" . implode("','",array_keys($articles)) . "')" ;
if(!$result = $dbwd->query($sql)) die('2 There was an error running the query [' . $dbwd->error . '] '.$sql);
while($o = $result->fetch_object()) {
	$title = $dbwd->real_escape_string ( $o->ips_site_page ) ;
	$sql = "UPDATE potential_new_pages SET status='DEL' WHERE status is null and id=" . $articles[$title]->id ;
	if(! $db->query($sql)) die('3 There was an error running the query [' . $db->error . '] '.$sql);
	unset ( $articles[$title] ) ;
}

while ( count($articles) > $size ) array_pop ( $articles ) ;

foreach ( $articles AS $a ) {
	print "<div class='well'>" ;
	print "<div><a style='font-weight:bold' target='_blank' href='//$language.$project.org/wiki/" . urlencode($a->page) . "'>" . $a->page . "</a>" ;
	print " | <a href='https://www.wikidata.org/w/index.php?search=" . urlencode($a->page) . "' target='_blank'>Search manually</a>" ;
	print " | <a href='https://www.wikidata.org/w/index.php?title=Special:NewItem&site=$site&page=" . urlencode($a->page) . "' target='_blank'>Create new item</a>" ;
	print "</div>" ;
	
	$url = "https://www.wikidata.org/w/api.php?action=query&list=search&srnamespace=0&format=json&srsearch=" . urlencode($a->page) ;
	$j = json_decode ( file_get_contents ( $url ) ) ;
	$list = $j->query->search ;
	
	if ( count ( $list ) > 0 ) {
		while ( count($list) > 5 ) array_pop ( $list ) ;
		print "<ul>" ;
		foreach ( $list AS $l ) {
			print "<li><a href='//www.wikidata.org/wiki/" . $l->title . "' target='_blank'>" . $l->title . "</a>" ;
			print "<br/>" . $l->snippet . "</li>" ;
		}
		print "</ul>" ;
	} else {
		print "<div><i>No Wikidata search results for that title</i></div>" ;
	}
	
//	print "<pre>" ; print_r ( $j ) ; print "</pre>" ;
	
	print "</div>" ;
	myflush();
}


//print "<pre>" ; print_r ( $articles ) ; print "</pre>" ;

print get_common_footer() ;

?>