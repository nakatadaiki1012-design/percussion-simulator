# 録音のクレジット

| 楽器 | 出典 | ライセンス |
|---|---|---|
| ドラムセット、ティンバレス、トライアングル、アゴゴ、ウッドブロック、コンガのベース | [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) | CC0（自由に使用可） |
| コンガ、ボンゴ、カホン、大太鼓・小太鼓、合わせシンバル、タンバリン、シェイカー、カウベル、クラベス、ギロ、ゴング、ウィンドチャイム | [VCSL – Versilian Community Sample Library](https://github.com/sgossner/VCSL) | CC0（自由に使用可） |
| タブラ（samples/tabla/） | TablaLab で使用していた Freesound の録音（ID 130404〜130430） | 一般公開する前に Freesound で各録音のライセンスを確認すること |

和太鼓（samples/wa/）は、本物の和太鼓の自由に使える録音が見つからなかったため、近い楽器の CC0 録音を加工して作っています（tools/build_samples.py）。
大太鼓は、大きな民族太鼓をマレットで叩いた録音（VSCO 2 CE）にティンパニ（VCSL）と民族太鼓のスティック打ち（VSCO）を重ね、本物の大太鼓の演奏から測った音色（音の高さごとの強さ）と消え方に合わせて整えています。演奏の音そのものは使っていません。締太鼓はスティックで叩いたタム（Virtuosity Drums）を元にしています。
- 大太鼓：VCSL の Bass Drum 1・2 ＋ バチの当たり音（合成）
- 長胴太鼓：VCSL の Tom 2（スティック）を低くしたもの ＋ バチの当たり音
- 締め太鼓：Virtuosity Drums のティンバレスを高くしたもの
- ふち：Virtuosity Drums のウッドブロックを低くしたもの
- 当たり鉦：VCSL の Anvil（金床）

ジェンベ・ドゥンドゥン・拍子木、ティンバレスのリム／パイラ、各「ミュート」は、自由に使える録音が見つからなかったため、今は合成音です。

録音から MP3 を作り直すときは `tools/build_samples.py` を実行します。

## 追加した楽器（2026-12）

- ティンパニ・マリンバ・シロフォン・ビブラフォン・グロッケン・チューブラーベル・バラフォン・カリンバ・フレームドラム・スリットドラム・カバサ・スレイベル・ビブラスラップ・ラチェット・スラップスティック・ブレーキドラム・ベルツリー・フレクサトーン・金床：VCSL（CC0）
- ダラブッカ・カスタネット・マラカス：sgossner/world-percussion（CC0）
- 鍵盤やカリンバで録音がない音の高さは、近い音の録音の高さを変えて鳴らしています。

## サンバ（2026-12）

サンバの楽器そのものの自由に使える録音が見つからなかったので、VCSL（CC0）の近い楽器の録音の高さや長さを変えて作っています。

- スルド：VCSL Tom 2（マレット）を低くしたもの
- カイシャ：VCSL Snare Drum, Modern 2
- ヘピニキ：VCSL Tom 1 を高くしたもの（リムは Snare の Xstick、手は Bongos のミュート）
- タンボリン：VCSL Bongos を高く・短くしたもの
- パンデイロ：VCSL Frame Drum（皮）＋ Tambourine 2（鈴）
- ガンザ：VCSL Shaker, Large ／ ヘコヘコ：VCSL Guiro を高くしたもの ／ アピート：VCSL Ball Whistle
- アゴゴ：Virtuosity Drums（小物ページと同じ）
- クイーカ：録音がないので合成音

## 日本の打楽器（2026-12）

専用の自由に使える録音が見つからなかったので、近い楽器の録音（VCSL・Virtuosity Drums、どちらも CC0）を加工しています。

- 小鼓：VCSL Bongos を低くしたもの ／ 大鼓：VCSL Bongos（ミュート）を高くし、硬い当たり音を足したもの
- 木魚：Virtuosity Drums のウッドブロックを低くしたもの
- 神楽鈴：VCSL Sleigh Bells ／ チャッパ：VCSL Finger Cymbals を低くしたもの
- おりん：録音がないので合成音

- 拍子木：VCSL のクラベス（低く加工）＋木の当たり音（Woodblock）を重ねたもの（CC0）

## 電子音から置き換えた録音（すべて CC0 / パブリックドメイン）
- ジェンベ（ベース・トーン）、ドゥンドゥン：VSCO-2-CE（https://github.com/sgossner/VSCO-2-CE）の民族太鼓の録音を加工
- ジェンベのスラップ・ベル、ティンバレスのリム・パイラ、コンガのベース：Don-Key Salsa Perc の同梱サンプル（https://github.com/manueljcamargop/donkey-salsa-perc、元は VCSL / Virtuosity Drums、CC0）
- りん：VCSL のハンドチャイム＋ネパールの鈴を重ねたもの

## カホン（samples/cajon/）
Karoryfer Lecolds「Gogodze Phu Vol I」（CC0 1.0）https://github.com/sfzinstruments/karoryfer.gogodze-phu-vol-i
前の面5か所・横2種・響き線を外した音。前と後ろのマイクを混ぜて使っています。


### 雅楽・能・歌舞伎

鉦鼓は金床（VCSL）、ツケはスラップスティックとウッドブロック（VCSL）、本釣鐘は下の梵鐘の録音を、小さい鐘の高さに上げて使っています。鞨鼓・能の太鼓は締太鼓の音、楽太鼓は大太鼓（コンサート用）の音の高さを変えて使っています。

### Wikimedia Commons の本物の録音

- **小鼓**（ポン・タ）：「Kotsuzumi demonstration 2019」作者 Zakuro Show、CC BY 3.0（https://creativecommons.org/licenses/by/3.0/）。演奏の映像の音から1打ずつ切り出して使用。
  https://commons.wikimedia.org/wiki/File:Kotsuzumi_demonstration_2019.webm
- **本釣鐘**：「Bonsyou5599.ogg」（滋賀県 長命寺の梵鐘）作者 Jnn、CC BY-SA（https://creativecommons.org/licenses/by-sa/4.0/）。1打を切り出し、高さを上げて使用。加工した音も CC BY-SA です。
  https://commons.wikimedia.org/wiki/File:Bonsyou5599.ogg

### 効果音ラボ（GitHub には入れていない音）

長胴太鼓の「ドン」とふちの「カッ」、小鼓の「ポン」の1つは、効果音ラボ（https://soundeffect-lab.info/）の音を使っています。
効果音ラボの決まりで、音のファイルを配ることはできないため、これらの音はアプリの中だけで使い、公開の GitHub には入れていません（`samples/private/` と `js/samples-private.js` は .gitignore）。
元の音を `../ext/wikimedia/user/` などに置いて `tools/private_sounds.sh` を実行すると作れます。ない場合は、前の音（自由に使える録音を加工したもの）で鳴ります。
