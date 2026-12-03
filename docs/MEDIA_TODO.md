# Media a produzir

O site funciona sem estes ficheiros (usa a colagem do logo, fotos Pexels e motion em código). Quando os tiveres, substituem os placeholders.

| Asset | Formato | Onde entra | Notas |
|---|---|---|---|
| Wordmark oficial "GRAND GALLERY / LISBOA" | SVG (fundo transparente), versões horizontal e empilhada + monograma GG | Navbar, hero, favicon, emails | Hoje é recriado em texto com a fonte Gloock (`src/components/Wordmark.astro`) |
| Vídeo do hero | MP4 H.264 + WebM, 10–20 s em loop, sem som, 1920×1080 (≤ 4 MB) e 1080×1920 para mobile (≤ 1.5 MB) | Hero | Luzes, texturas, pormenores de cenário — sem caras reconhecíveis sem autorização |
| Teaser do Assalto ao Carnaval | 9:16, 6–10 s | Waitlist, Story, anúncios | Máscaras, losangos de arlequim, magenta/violeta |
| Moodboard de dress code | 6–9 fotos 4:5 | Cartão do capítulo / FAQ | Referências de máscaras e outfits |
| Fotos do 1.º capítulo | JPG originais | Galeria (Fase 4), "Past nights", prova social | Com autorização de uso de imagem à entrada |
| Gravações de ecrã do ecossistema | 9:16, 5–8 s cada: jogos, reações, Live Cam, Jukebox, Wallet | Secção "Your phone runs the room" | Hoje são mockups em HTML/CSS |

## Adicionado no redesign (nov. 2026)

| Asset | Onde entra | Como adicionar |
|---|---|---|
| Vídeos do carrossel do hero (fundo inteiro) | Hero | MP4 em `public/media/` e entrada em `heroMedia` (`src/config/site.ts`) |
| Fotos reais dos capítulos | Hero, Experience, Chapters | Hoje são fotos do Pexels (ver MEDIA_CREDITS.md). Substituir por fotos próprias: novo ficheiro em `src/assets/photos/` e trocar a chave em `heroMedia`, `experienceSlides` ou `chapterPhotos` (`src/config/site.ts`) |
| Print de cada perfil social (Instagram, TikTok, Shotgun, Threads, Facebook) | Contact | `src/assets/social/<rede>.webp` (aparece automaticamente); preencher os URLs em `site.social`. Feed do Instagram ao vivo: definir `INSTAGRAM_TOKEN` (ver `src/pages/api/instagram.ts`) |
| Gravação de ecrã da app (9:16) | Experience → telemóvel | `public/media/app-demo.mp4` e `site.appDemoVideo = '/media/app-demo.mp4'` |
