<?php

function route_content(string $slug, string $language = 'fr'): ?array
{
    $english = $language === 'en';
    $routes = [
        'ruelles-au-port' => [
            'title' => $english ? 'Old Town to the Harbour' : 'Des ruelles au port',
            'description' => $english
                ? 'A self-guided walk from Place Masséna through the lanes and landmarks of Old Nice to Port Lympia.'
                : 'Un itinéraire autonome entre les places, ruelles et façades du Vieux-Nice, jusqu’au Port Lympia.',
            'distance' => $english ? 'Approx. 2.7–3.2 km' : 'Environ 2,7–3,2 km',
            'duration' => $english ? 'Approx. 2 h–2 h 45' : 'Environ 2 h–2 h 45',
            'difficulty' => $english ? 'Moderate' : 'Modérée',
            'start' => $english ? 'Place Masséna' : 'Place Masséna',
            'finish' => $english ? 'Port Lympia' : 'Port Lympia',
            'estimate' => $english
                ? 'Design estimates only; distances and times have not been GPS-measured. Cobbles and narrow lanes; full accessibility is not guaranteed.'
                : 'Estimations de conception uniquement, distances et durées non mesurées par GPS. Pavés et ruelles étroites ; l’accessibilité intégrale n’est pas garantie.',
            'steps' => $english ? [
                ['Place Masséna', 'Start. Compare the open square with the narrow streets of Old Nice.'],
                ['Opéra Nice Côte d’Azur', 'Exterior view. The current building was built in 1885 and listed as a historic monument in 1992.'],
                ['Cours Saleya', 'Market only when present; check the market calendar before your visit.'],
                ['Cathédrale Sainte-Réparate', 'Observe the exterior.'],
                ['Palais Lascaris', 'Exterior stop is optional. The museum interior is optional and has no lift.'],
                ['Place Garibaldi', 'Continue through the historic neighbourhood towards the harbour.'],
                ['Port Lympia', 'Finish.'],
            ] : [
                ['Place Masséna', 'Départ. Comparez la vaste place aux rues étroites du Vieux-Nice.'],
                ['Opéra Nice Côte d’Azur', 'Observation extérieure. Le bâtiment actuel a été construit en 1885 et classé monument historique en 1992.'],
                ['Cours Saleya', 'Marché seulement s’il est présent ; confirmez le calendrier avant la visite.'],
                ['Cathédrale Sainte-Réparate', 'Observation extérieure.'],
                ['Palais Lascaris', 'Arrêt extérieur facultatif. La visite intérieure du musée est facultative et le bâtiment n’a pas d’ascenseur.'],
                ['Place Garibaldi', 'Poursuivez dans le quartier historique en direction du port.'],
                ['Port Lympia', 'Arrivée.'],
            ],
            'food' => [
                'title' => $english ? 'Optional food stop — individual purchase, not included' : 'Arrêt gourmand facultatif — achat individuel, non inclus',
                'text' => $english
                    ? 'Chez Pipo, 13 rue Bavastro. Specialities include socca. Opening hours, prices and availability must be checked; no meal or tasting is included. No partnership.'
                    : 'Chez Pipo, 13 rue Bavastro. Spécialités dont la socca. Horaires, prix et disponibilités à revérifier ; aucun repas ni dégustation n’est inclus. Aucun partenariat.',
                'links' => [
                    ['Chez Pipo — carte', 'https://www.chezpipo.fr/fr/la-carte'],
                    ['Chez Pipo — contact', 'https://www.chezpipo.fr/fr/contact'],
                ],
            ],
            'sources' => [
                ['Ville de Nice — Opéra Nice Côte d’Azur', 'https://www.nice.fr/lieux/opera-nice-cote-dazur/'],
                ['Ville de Nice — Palais Lascaris', 'https://www.nice.fr/lieux/palais-lascaris/'],
            ],
            'seasonal' => $english
                ? 'Check opening times, access conditions, works, the Cours Saleya market calendar and business details before setting out.'
                : 'Vérifiez les horaires, conditions d’accès, travaux, calendrier du marché du Cours Saleya et informations des commerces avant le départ.',
        ],
        'ville-villegiature-hiver' => [
            'title' => $english ? 'Winter Resort Nice' : 'Nice, ville de villégiature d’hiver',
            'description' => $english
                ? 'A self-guided route exploring Nice’s winter-resort heritage, from Villa Masséna to Jardin Albert 1er.'
                : 'Un parcours autonome à la découverte de la villégiature hivernale, de la Villa Masséna au Jardin Albert 1er.',
            'distance' => $english ? 'Approx. 1.5–2 km' : 'Environ 1,5–2 km',
            'duration' => $english ? 'Approx. 1 h 15–2 h, excluding an interior visit' : 'Environ 1 h 15–2 h, hors visite intérieure',
            'difficulty' => $english ? 'Easy to moderate' : 'Faible à modérée',
            'start' => $english ? 'Villa Masséna' : 'Villa Masséna',
            'finish' => $english ? 'Jardin Albert 1er' : 'Jardin Albert 1er',
            'estimate' => $english
                ? 'Design estimates only; distance and duration have not been GPS-measured. Plan for sun and heat; check for works and events.'
                : 'Estimations de conception uniquement, distance et durée non mesurées par GPS. Prévoyez soleil et chaleur ; vérifiez travaux et événements.',
            'steps' => $english ? [
                ['Villa Masséna', 'Exterior. Built in 1898–1901 as the winter residence of Prince Victor d’Essling; donated to the City in 1919; museum opened in 1921. An interior visit is optional; check opening hours and conditions.'],
                ['Promenade des Anglais', 'UNESCO describes a coastal path laid out in 1824 by British winter visitors. Nice was inscribed on the UNESCO World Heritage List in 2021.'],
                ['Negresco façade', 'Exterior/public-space view only; hotel entry is not promised.'],
                ['Jardin Albert 1er', 'Finish. Seasonal opening hours should be checked.'],
            ] : [
                ['Villa Masséna', 'Extérieur. Construite en 1898–1901 comme résidence d’hiver du prince Victor d’Essling ; donnée à la Ville en 1919 ; musée inauguré en 1921. Visite intérieure facultative ; horaires et conditions à vérifier.'],
                ['Promenade des Anglais', 'L’UNESCO cite un chemin côtier aménagé en 1824 par des hivernants britanniques. Nice a été inscrite au patrimoine mondial de l’UNESCO en 2021.'],
                ['Façade du Negresco', 'Observation extérieure depuis l’espace public uniquement ; l’entrée de l’hôtel n’est pas promise.'],
                ['Jardin Albert 1er', 'Arrivée. Horaires saisonniers à confirmer.'],
            ],
            'food' => [
                'title' => $english ? 'Optional food stop — individual purchase, not included' : 'Arrêt gourmand facultatif — achat individuel, non inclus',
                'text' => $english
                    ? 'Maison Auer, 7 rue Saint-François-de-Paule. Confectionery is for individual purchase and is not included. This is an optional detour, not a stop on the validated route; check opening hours, stock and prices. No partnership.'
                    : 'Maison Auer, 7 rue Saint-François-de-Paule. Confiseries à acheter individuellement, non incluses. Détour facultatif, non présenté comme arrêt inclus ni comme étape d’un tracé validé ; horaires, stock et prix à revérifier. Aucun partenariat.',
                'links' => [
                    ['Maison Auer', 'https://www.maison-auer.com/'],
                ],
            ],
            'sources' => [
                ['Ville de Nice — Musée Masséna', 'https://www.nice.fr/lieux/musee-massena/'],
                ['UNESCO — Nice, Winter Resort Town of the Riviera', 'https://whc.unesco.org/en/list/1635/'],
                ['Ville de Nice — Jardin Albert 1er', 'https://www.nice.fr/lieux/jardin-albert-1er/'],
            ],
            'seasonal' => $english
                ? 'Check opening hours and access conditions, seasonal garden hours, works, events and business details before setting out.'
                : 'Vérifiez horaires et conditions d’accès, horaires saisonniers du jardin, travaux, événements et informations des commerces avant le départ.',
        ],
    ];

    return $routes[$slug] ?? null;
}
