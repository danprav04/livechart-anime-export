(async function downloadAnilistCompatible() {
    console.log("Starting extraction of all 'Completed' items...");
    const completedUrl = 'https://www.livechart.me/users/DaNamme/library?layout=regular&sort=next_release_countdown&statuses%5B%5D=completed&titles=english&username=DaNamme';
    let allCompleted = [];

    // Loops through pages 1 to 3 to get all 222 items
    for (let page = 1; page <= 3; page++) {
        console.log(`Fetching page ${page}...`);
        const response = await fetch(`${completedUrl}&page=${page}`);
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const cards = Array.from(doc.querySelectorAll('article.card[data-user-library-anime-id]'));
        if (cards.length === 0) break;

        const pageItems = cards.map(card => {
            const rating = card.querySelector('[data-user-library-anime-target="ownerRating"]');
            const progress = card.querySelector('[data-user-library-anime-target="episodeProgress"]');
            const notes = card.querySelector('[data-user-library-anime-target="myNotesContainer"]');

            return {
                mediaId: card.dataset.userLibraryAnimeId,
                title: {
                    romaji: card.dataset.userLibraryAnimeRomajiTitle,
                    english: card.dataset.userLibraryAnimeEnglishTitle,
                    userPreferred: card.dataset.userLibraryAnimeTitle
                },
                status: "COMPLETED",
                score: (rating && rating.textContent !== '–') ? parseFloat(rating.textContent) : 0,
                progress: progress ? parseInt(progress.textContent) : parseInt(card.dataset.userLibraryAnimeEpisodeCount),
                repeat: 0,
                notes: notes ? notes.getAttribute('title') : ""
            };
        });

        allCompleted = allCompleted.concat(pageItems);
    }

    // Generate and trigger download
    const blob = new Blob([JSON.stringify(allCompleted, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'livechart_to_anilist.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log(`Success! Downloaded ${allCompleted.length} items.`);
})();
