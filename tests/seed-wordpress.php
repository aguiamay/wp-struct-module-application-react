<?php

use BlogHub\Modules\Communications\Fields\PostFields;
use BlogHub\Modules\Communications\Taxonomies\ContentTaxonomies;
use BlogHub\Tests\Fixtures\DemoContent;

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'blog-hub-test' !== getenv( 'DDEV_SITENAME' ) || ! is_file( dirname( ABSPATH ) . '/.blog-hub-test-fixture' ) ) {
	throw new RuntimeException( 'Use a disposable blog-hub-test project.' );
}
require_once ABSPATH . 'wp-content/tests/Fixtures/DemoContent.php';
$demo = ( new DemoContent() )->seed();
foreach ( array( 'private' => 'Private', 'sem-conteudo' => 'Sem conteúdo' ) as $slug => $name ) {
	if ( ! term_exists( $slug, ContentTaxonomies::AUDIENCE ) ) {
		wp_insert_term( $name, ContentTaxonomies::AUDIENCE, array( 'slug' => $slug ) );
	}
}
wp_add_object_terms( $demo['news'][0], 'private', ContentTaxonomies::AUDIENCE );
for ( $i = 1; $i <= 12; ++$i ) {
	$slug = 'noticia-de-referencia-' . $i;
	$existing = get_page_by_path( $slug, OBJECT, 'bh_cc_news' );
	if ( $existing ) {
		continue;
	}
	$id = wp_insert_post( array(
		'post_type' => 'bh_cc_news',
		'post_status' => 'publish',
		'post_title' => 'Notícia de referência ' . $i,
		'post_name' => $slug,
		'post_excerpt' => 'Conteúdo sintético para conferir a paginação da Central.',
	) );
	wp_set_object_terms( $id, 'pf', ContentTaxonomies::AUDIENCE );
	wp_set_object_terms( $id, 'campanhas', ContentTaxonomies::SUBJECT );
}
$now = new DateTimeImmutable( 'now', new DateTimeZone( 'UTC' ) );
foreach ( array( -15, -30, 90, 180, -180 ) as $index => $minutes ) {
	update_post_meta( $demo['lives'][ $index ], PostFields::STARTS_AT, $now->modify( $minutes . ' minutes' )->format( 'Y-m-d\TH:i:s\Z' ) );
}
WP_CLI::line( wp_json_encode( $demo ) );
