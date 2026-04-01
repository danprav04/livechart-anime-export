
(async function downloadAnilistXMLFixed() {
    console.log("Generating AniList-compatible XML for 495 items...");

    const baseUrl = 'https://www.livechart.me/users/DaNamme/library?layout=regular&sort=next_release_countdown&statuses[]=watching&statuses[]=completed&statuses[]=rewatching&statuses[]=planning&statuses[]=considering&statuses[]=paused&statuses[]=dropped&statuses[]=skipping&titles=english&username=DaNamme';

    let allItems = [];

    for (let page = 1; page <= 5; page++) {
        console.log(`Fetching page ${page}...`);
        try {
            const response = await fetch(`${baseUrl}&page=${page}`);
            const html = await response.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');

            const cards = Array.from(doc.querySelectorAll('article.card[data-user-library-anime-id]'));
            if (cards.length === 0) break;

            const pageItems = cards.map(card => {
                const ratingElement = card.querySelector('[data-user-library-anime-target="ownerRating"]');
                const progressElement = card.querySelector('[data-user-library-anime-target="episodeProgress"]');
                const notesElement = card.querySelector('[data-user-library-anime-target="myNotesContainer"]');

                let score = (ratingElement && ratingElement.textContent.trim() !== '–') ? ratingElement.textContent.trim() : "0";
                let progress = progressElement ? progressElement.textContent.trim() : "0";

                const lcStatus = card.dataset.libraryStatus || "";
                const anilistStatus = {
                    'watching': 'Watching',
                    'completed': 'Completed',
                    'planning': 'Plan to Watch',
                    'considering': 'Plan to Watch',
                    'paused': 'On-Hold',
                    'dropped': 'Dropped',
                    'rewatching': 'Watching',
                    'skipping': 'Dropped'
                }[lcStatus] || 'Plan to Watch';

                return {
                    title: card.dataset.userLibraryAnimeTitle,
                    status: anilistStatus,
                    score: score,
                    progress: progress,
                    notes: notesElement ? notesElement.getAttribute('title') : ""
                };
            });

            allItems = allItems.concat(pageItems);
        } catch (err) {
            console.error(`Error on page ${page}:`, err);
        }
    }

    let xml = `<?xml version="1.0" encoding="UTF-8" ?>
<myanimelist>
    <myinfo>
        <user_name>DaNamme</user_name>
        <user_export_type>1</user_export_type>
        <user_total_anime>${allItems.length}</user_total_anime>
    </myinfo>`;

    allItems.forEach(item => {
        xml += `
    <anime>
        <series_title><![CDATA[${item.title}]]></series_title>
        <my_watched_episodes>${item.progress}</my_watched_episodes>
        <my_score>${item.score}</my_score>
        <my_status>${item.status}</my_status>
        <my_start_date>0000-00-00</my_start_date>
        <my_finish_date>0000-00-00</my_finish_date>
        <my_comments><![CDATA[${item.notes}]]></my_comments>
        <update_on_import>1</update_on_import>
    </anime>`;
    });

    xml += `\n</myanimelist>`;

    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anilist_import_fixed.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log(`Success! File 'anilist_import_fixed.xml' downloaded with ${allItems.length} items.`);
})();