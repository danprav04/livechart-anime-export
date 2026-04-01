
(async function downloadFullLibraryFixed() {
    console.log("Starting extraction of all library entries (approx 500 items)...");

    // Base URL with all categories included
    const baseUrl = 'https://www.livechart.me/users/DaNamme/library?layout=regular&sort=next_release_countdown&statuses[]=watching&statuses[]=completed&statuses[]=rewatching&statuses[]=planning&statuses[]=considering&statuses[]=paused&statuses[]=dropped&statuses[]=skipping&titles=english&username=DaNamme';

    let allItems = [];

    // We explicitly fetch 5 pages to cover the 495 items
    for (let page = 1; page <= 5; page++) {
        console.log(`Fetching page ${page} of 5...`);
        try {
            const response = await fetch(`${baseUrl}&page=${page}`);
            const html = await response.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');

            const cards = Array.from(doc.querySelectorAll('article.card[data-user-library-anime-id]'));
            if (cards.length === 0) {
                console.log(`No items found on page ${page}, stopping.`);
                break;
            }

            const pageItems = cards.map(card => {
                const rating = card.querySelector('[data-user-library-anime-target="ownerRating"]');
                const progress = card.querySelector('[data-user-library-anime-target="episodeProgress"]');
                const notes = card.querySelector('[data-user-library-anime-target="myNotesContainer"]');

                const lcStatus = card.dataset.libraryStatus || "";
                const anilistStatus = {
                    'watching': 'CURRENT',
                    'completed': 'COMPLETED',
                    'planning': 'PLANNING',
                    'considering': 'PLANNING',
                    'paused': 'PAUSED',
                    'dropped': 'DROPPED',
                    'rewatching': 'CURRENT',
                    'skipping': 'DROPPED'
                }[lcStatus] || 'PLANNING';

                return {
                    mediaId: card.dataset.userLibraryAnimeId,
                    title: {
                        romaji: card.dataset.userLibraryAnimeRomajiTitle,
                        english: card.dataset.userLibraryAnimeEnglishTitle,
                        userPreferred: card.dataset.userLibraryAnimeTitle
                    },
                    status: anilistStatus,
                    score: (rating && rating.textContent.trim() !== '–') ? parseFloat(rating.textContent) : 0,
                    progress: progress ? parseInt(progress.textContent) : 0,
                    notes: notes ? notes.getAttribute('title') : ""
                };
            });

            allItems = allItems.concat(pageItems);
            console.log(`Page ${page} complete. Total items so far: ${allItems.length}`);
        } catch (err) {
            console.error(`Error on page ${page}:`, err);
        }
    }

    // Generate and download
    const blob = new Blob([JSON.stringify(allItems, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'full_library_495_items.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log(`Done! Final count: ${allItems.length} items.`);
})();