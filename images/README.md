# Gemini 画像プロンプト集

> **今の状況**：全21ページの写真（`scene_*.jpg`）を組み込み済み。横画面では写真の上で叩けて、叩くと写真の楽器が動きます。
> 鍵盤の写真は、手前の列を白鍵、奥の列を黒鍵として左から順に音を割り当てています（Gemini の写真は本物と黒鍵の並びが少し違うことがあります）。
> 写真の位置合わせは `js/scenes.js` に書いてあります。写真を作り直したら、位置も合わせ直す必要があります。

## 考え方：楽器ごとではなく「ページごとに1枚の写真」

今の絵がリアルに見えない一番の理由は、楽器を1つずつ真上から描いて並べているため、光の当たり方や角度がバラバラなことです。
GarageBand のような本物っぽさを出すには、**ページ全体を1枚の写真として作る**のが一番です。

- 叩く人の目線から少し見下ろした角度で、全部の楽器が1枚に写っている写真
- 叩く場所（ヘッドの中央・ふち・リムなど）は、できた写真に合わせて Claude が後から重ねます。だから楽器の配置が多少違っても大丈夫です
- 横長（16:9）を1枚。縦画面用（9:16）は余裕があれば

## 使い方

1. 下の「共通ルール」と、各ページのプロンプトを**つなげて** Gemini に貼る（英語のほうが指示が通りやすいので英語で書いています）
2. 気に入るまで作り直す（下の「よくある失敗と直し方」も参考に）
3. できた画像をこのチャットに貼る → Claude が背景処理と、叩く場所の位置合わせをしてアプリに組み込みます

---

## 共通ルール（毎回、各プロンプトの後ろに付ける）

```
Photorealistic studio product photograph, 16:9 landscape, 2048x1152.
Camera at the player's position, looking down at about 55 degrees, 35mm lens.
Everything in sharp focus from front to back (deep depth of field, f/11), no motion blur.
Every instrument fully visible and not cropped by the frame, with a little space between instruments so they do not overlap.
Warm key light from the upper left, soft fill, subtle rim light, realistic reflections on metal and lacquer, natural wood grain and skin texture.
Dark, uncluttered background that fades to near-black at the edges.
No people, no hands, no drumsticks lying on the heads, no text, no logos, no brand names, no watermark.
```

---

## 1. ドラム（ファイル名：scene_kit.jpg）✅

```
A complete five-piece acoustic drum kit in deep wine-red lacquer with chrome hardware, seen from the drummer's seat.
Left to right: hi-hat (two gold cymbals on a stand) with its foot pedal at the bottom left; snare drum (chrome shell, white coated head) in front of the drummer, slightly left;
two rack toms mounted above the bass drum; a large floor tom on the right; the bass drum in the center back with its round front head visible;
a gold crash cymbal high on the left, a large gold ride cymbal on the right.
All drum heads are white coated heads, clearly visible and facing up toward the camera.
The kit stands on a dark red Persian rug in a dim recording studio.
```

## 2. タブラ（scene_tabla.jpg）✅

```
An Indian tabla pair placed on round cloth ring cushions on a deep red patterned carpet, seen from the player's seat.
On the left: the bayan, a large polished copper bass drum with a goatskin head and a black syahi spot placed off-center toward the back.
On the right: the dayan, a smaller dark sheesham-wood treble drum with a goatskin head, a large round black syahi in the exact center,
leather straps and small cylindrical wooden tuning blocks around its body.
Both heads face upward toward the camera and fill most of the frame. Warm, intimate lighting like a concert of Indian classical music.
```

## 3. ジェンベ（scene_djembe.jpg）✅

```
A West African djembe and a dunun drum on a dark wooden stage floor, seen from above at the player's position.
On the left, large: the djembe with a natural goatskin head (light tan with small hair fringe at the edge), white rope tuning with a diamond pattern down the carved wooden body.
On the right: a dunun (cylindrical bass drum lying on its side, cowhide head facing the camera) with a small iron bell mounted on top of it.
```

## 4. ティンバレス（scene_timbales.jpg）✅

```
A pair of Latin timbales on a chrome stand, seen from the player's position.
The smaller drum (13 inch) on the left and the larger drum (14 inch) on the right, both with polished chrome shells and white heads facing up.
Two black cowbells mounted on a bar between and above the drums, the left cowbell larger than the right.
```

## 5. コンガ・ボンゴ（scene_conga.jpg）✅

```
Three wooden conga drums standing in a row, seen from the player's position: quinto (smallest) on the left, conga in the middle, tumba (largest) on the right.
Natural honey-colored wood staves, chrome rims and tuning lugs, natural rawhide heads facing up.
In front of them, at the bottom center: a pair of wooden bongos (small drum on the left, larger on the right) joined by a center block.
```

## 6. カホン（scene_cajon.jpg）✅

```
A Peruvian cajon (wooden box drum) seen from straight in front at the player's eye level, standing on a dark wooden floor.
The front playing surface (tapa) is a light birch plywood panel with visible wood grain and small screws in the corners, framed by darker walnut sides.
The cajon fills the center of the frame vertically.
```

## 7. 大太鼓・小太鼓（scene_orch.jpg）✅

```
Concert percussion for a Japanese school brass band, on a dark stage.
On the left, very large: a concert bass drum on a wooden cradle stand, standing upright so its big white calfskin-style head faces the camera, dark wooden hoops with many chrome tension rods.
On the right, lower: a concert snare drum on a stand with a white coated head facing up and a chrome shell.
Upper right: a pair of hand-held clash cymbals with leather straps, shown side by side facing the camera.
```

## 8. 和太鼓（scene_wa.jpg）✅

```
A Japanese taiko set on a polished hinoki wooden stage, dramatic warm spotlight, seen from the player's position.
On the left, very large: an odaiko (great drum) on a tilted wooden stand, its cowhide head facing the camera, keyaki wood body with two rows of large brass tacks around the head.
In the center: a nagado-daiko (medium barrel drum) on a slanted stand, cowhide head facing the camera, brass tacks.
On the right: a shime-daiko (small tightly-tuned drum) on a low stand, white head, black lacquered frame, tightened with orange-yellow ropes in a zigzag pattern.
Upper right: an atarigane (small brass hand gong used in Japanese festivals) with a red cord.
```

## 9. トライアングル・小物（scene_perc.jpg）✅

```
A collection of small hand percussion instruments neatly arranged on a dark velvet cloth on a table, seen from above at about 70 degrees,
laid out in a clear grid with space between each item:
top row: a steel triangle hanging from a clip with its beater, a wooden tambourine with brass jingles, a black cowbell, a pair of brass agogo bells;
middle row: two rosewood claves, two wooden temple-style woodblocks (high and low), a gourd guiro with its scraper;
bottom row: a metal tube shaker, Japanese hyoshigi (two wooden clappers tied with a red cord), a small bronze gong hanging in a wooden frame, a wind chime (mark tree) with hanging silver bars.
```

---

## 10. ティンパニ（scene_timp.jpg）✅

```
Four orchestral timpani (32, 29, 26 and 23 inch) with polished hammered-copper bowls and white calfskin-look heads, arranged in a gentle arc from large on the left to small on the right, seen from the timpanist's seat. Chrome tuning handles around each rim, foot pedals visible at the bottom. Concert hall stage with a dark wooden floor.
```

## 11. マリンバ（scene_mar.jpg）✅

```
A professional concert marimba seen from the player's position, the whole keyboard filling the width of the frame from the low bars on the left to the high bars on the right. Wide rosewood bars (natural keys in the front row, sharps and flats in the raised back row), gold resonator tubes below. Range C3 to C6 (3 octaves). Dark stage.
```

## 12. シロフォン（scene_xyl.jpg）✅

```
A concert xylophone seen from the player's position, the whole keyboard filling the width of the frame, low bars on the left. Narrow, light honey-colored rosewood bars, sharps and flats in the raised back row, short resonator tubes below. About 2.5 octaves. Dark stage.
```

## 13. ビブラフォン（scene_vib.jpg）✅

```
A vibraphone seen from the player's position, the whole keyboard filling the width of the frame, low bars on the left. Satin silver aluminium bars, sharps and flats in the raised back row, silver resonator tubes below with the small rotating fans visible, damper pedal underneath. About 2.5 octaves (C3 to F5). Dark jazz-club stage.
```

## 14. 鉄琴・グロッケン（scene_glk.jpg）✅

```
An orchestral glockenspiel lying open in its case on a stand, seen from the player's position and filling the width of the frame. Shiny steel bars, low notes on the left, sharps and flats in the raised back row. About 2.5 octaves (G4 to C7). Dark stage.
```

## 15. チューブラーベル（scene_tb.jpg）✅

```
A set of orchestral tubular bells (chimes) hanging from a tall wooden frame, seen from the front. 18 brass tubes in two rows, natural notes in the front row and sharps/flats in the back row, longest tubes on the left getting shorter to the right. All tube tops visible. Dark concert stage.
```

## 16. バラフォン（scene_bal.jpg）✅

```
A traditional West African balafon seen from the player's position and filling the width of the frame: 15 hand-carved wooden bars tied with leather onto a bamboo frame, calabash gourd resonators hanging underneath, largest bars on the left. Earthy, warm light on a dark floor.
```

## 17. カリンバ（scene_kal.jpg）✅

```
A 17-key wooden kalimba (thumb piano) photographed from directly above, centered and large in the frame: polished hardwood body with a round sound hole, 17 silver metal tines with the longest in the middle and shorter tines alternating out to both sides. Plain dark background.
```

## 18. ダラブッカ・フレームドラム（scene_world.jpg）✅

```
A set of Middle Eastern and North African hand drums on a rug: a large wooden frame drum with a natural skin head (left), a small frame drum with brass jingles (front center), a decorated metal darbuka (goblet drum) standing upright showing its head (right), and a wooden slit drum (log drum) with two tongues (back center).
```

## 19. 小物2（scene_perc2.jpg）✅

```
Eleven small percussion instruments neatly laid out on a dark velvet cloth: a pair of castanets, a pair of maracas, a cabasa, sleigh bells on a handle, a vibraslap, a ratchet, a slapstick (whip), a car brake drum, a bell tree, a flexatone, and a small anvil.
```

---

## 20. サンバ（scene_samba.jpg）✅

```
A Brazilian samba percussion set arranged on a dark wooden stage, all heads facing up toward the camera: two large surdo bass drums with silver shells on the left, a caixa snare drum and a repinique drum in the middle, a cuica friction drum, a pandeiro with metal jingles, a small tamborim with its thin stick, a double agogo bell, a metal ganza shaker tube, a metal reco-reco spring scraper, and a samba whistle (apito) on the right.
```

---

## 21. 日本の打楽器（scene_jp.jpg）✅

```
Traditional Japanese percussion instruments neatly arranged on a dark red felt cloth over a wooden stage, seen from above at an angle, every instrument separated with space between them: a kotsuzumi shoulder drum with orange-red cords and its skin head facing up, an otsuzumi hip drum with pale cream head and cords facing up, two red-lacquered round wooden mokugyo temple blocks (one large, one small) on small cushions, two brass rin singing bowls (one large, one small) on red cushions with their openings facing up, a kagura suzu bell tree with golden bells on a wooden handle with colored ribbons, and a pair of small bronze chappa hand cymbals with red cords.
```

---

## 縦画面用を作るとき

共通ルールの `16:9 landscape, 2048x1152` を `9:16 portrait, 1152x2048` に変え、各プロンプトの最後に次を足します。

```
Arrange the instruments vertically to fit a tall phone screen, keeping every instrument fully visible.
```

## 22. 要塞ドラム（大型ドラムセット）（scene_fort.jpg）✅

```
Photorealistic wide landscape photo (16:9) of a huge "fortress" style rock drum kit in a dark recording studio, seen from the front and slightly above (drummer's audience view), the whole kit fully inside the frame with a little floor visible around it.
The kit: two bass drums side by side (double kick, front heads facing the camera, no logos), one snare drum in the center, six rack toms in an arc above the bass drums from small (left) to large (right), two floor toms on the right, a hi-hat on the left,
and many cymbals on stands around the top: two crash cymbals, one china cymbal (upturned edge), one splash cymbal, one large ride cymbal on the right, one stack cymbal, plus a cowbell mounted on the bass drum.
Deep wine-red sparkle drum shells with chrome hardware, white coated drum heads facing up toward the camera so the playing surfaces are clearly visible, cymbals clearly separated from each other and not overlapping the drum heads.
Warm moody studio lighting, sharp focus everywhere, no person, no hands, no sticks, no text, no logos.
```

## 23. 雅楽（scene_gagaku.jpg）✅

```
Photorealistic wide landscape photo (16:9) of traditional Japanese gagaku court music percussion instruments on a dark polished wooden stage with a deep green cloth, seen from the front and slightly above, all instruments fully inside the frame with space between them:
on the left, a kakko barrel drum lying horizontally on a low black-lacquered stand, both skin heads with black and white painted rings visible, two thin wooden sticks resting on the stand;
in the center, a large gakudaiko drum hanging inside a tall round red-lacquered frame decorated with golden flame-shaped ornaments, its painted head with a red and gold mitsudomoe swirl crest facing the camera, a pair of padded beaters leaning against the stand;
on the right, a shoko small bronze gong hanging inside a smaller round ornate red-and-gold frame, its bronze face facing the camera, two thin horn-tipped sticks resting beside it.
Warm dim lighting like a shrine hall at night, sharp focus everywhere, no person, no hands, no text, no logos.
```

---

## 24. 能（scene_noh.jpg）✅

```
Photorealistic wide landscape photo (16:9) of the three percussion instruments of a Japanese Noh play (hayashi) placed on a light hinoki wood Noh stage floor, with a softly lit painted old pine tree on the wooden back wall, seen from the front and slightly above, all instruments fully inside the frame with space between them:
on the left, a kotsuzumi shoulder drum with orange-red cords, its pale skin head facing the camera;
in the middle, an otsuzumi hip drum with cream-white skin heads and orange-red cords, slightly larger, its head facing the camera;
on the right, a Noh taiko (small shime-daiko) resting tilted on a low wooden stand with its round cowhide head facing up toward the camera, a small round deerskin patch in the center of the head, and two short thick wooden bachi sticks laid across the stand.
Calm warm stage lighting, sharp focus everywhere, no person, no hands, no text, no logos.
```

---

## 25. 歌舞伎（scene_kabuki.jpg）✅

```
Photorealistic wide landscape photo (16:9) of traditional Japanese kabuki sound-effect percussion instruments (geza ongaku) arranged on a dark wooden stage floor in front of a black, green and persimmon striped kabuki curtain, seen from the front and slightly above, all instruments fully inside the frame with space between them:
front left, a tsuke-ita flat rectangular wooden board lying on the floor with two square wooden tsuke clappers on it;
front center, a pair of hyoshigi wooden clappers (two rectangular hardwood sticks joined by a cord);
left back, a miya-daiko barrel drum with a red-brown wooden body and tacks, standing on a low wooden stand with its head tilted toward the camera, two thick bachi sticks resting on it;
right back, a small honzuri-gane temple bell (dark bronze, bonsho-shaped) hanging from a wooden frame with a small padded wooden striker;
on the right, a red-lacquered round mokugyo temple block on a cushion, a brass rin singing bowl on a red cushion with its opening facing up, a pair of small bronze chappa hand cymbals with red cords, and an atarigane small bronze gong bowl with a deer-horn striker.
Warm theatrical lighting, sharp focus everywhere, no person, no hands, no text, no logos.
```

## 26. 和太鼓に神楽鈴を足す（scene_wa.jpg を作り直す）

今の和太鼓の写真（scene_wa.jpg）を Gemini に貼って、次の文で「足して」もらうのがおすすめです（楽器の位置が変わらないので、叩く場所の位置合わせが少なくて済みます）。

```
Edit this photo: add a Japanese kagura suzu (a shrine bell tree: a wooden handle with three tiers of small round golden bells and long red, green, white, yellow and purple ribbons) lying on a small dark red cushion on the wooden floor in the empty space at the bottom center of the image, between the big drum's stand and the middle drum. Keep everything else in the photo exactly the same: same drums, same positions, same lighting and camera angle. The bell tree must be fully inside the frame. No person, no hands, no text.
```

## よくある失敗と直し方（Gemini への追加の頼み方）

| 失敗 | 追加で頼む言葉 |
|---|---|
| 楽器が画面の端で切れている | `Zoom out a little so every instrument is fully inside the frame.` |
| 文字やロゴが入った | `Remove all text and logos from the drum heads and shells.` |
| ヘッドが横向きで叩く面が見えない | `Tilt the drums so the heads face up toward the camera.` |
| 奥がボケている | `Make everything sharp, no background blur.` |
| 人や手が写っている | `Remove the person and hands, show only the instruments.` |
| 楽器が重なっている | `Spread the instruments apart so none of them overlap.` |
| 明るすぎて安っぽい | `Darker, moodier studio lighting with warm highlights.` |

## 1枚の写真がうまくいかないときの予備（楽器ごと）

どうしてもまとまらないときは、楽器ごとに作る方法も使えます（今のアプリはこちらにも対応済み）。

```
Photorealistic product photo of [楽器の説明], seen from directly above, perfectly centered, the instrument's outer edge touching the edges of a square 1024x1024 frame,
pure black background, even studio lighting, sharp focus, no text, no logos, no hands.
```

ファイル名は `kick.png`、`snare.png`、`djembe.png`、`odaiko.png` などです（全一覧は `js/pages.js` の `img:` の部分）。
