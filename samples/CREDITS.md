# 録音のクレジット

| 楽器 | 出典 | ライセンス |
|---|---|---|
| ドラムセット、ティンバレス、トライアングル、アゴゴ、ウッドブロック、コンガのベース | [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) | CC0（自由に使用可） |
| コンガ、ボンゴ、カホン、大太鼓・小太鼓、合わせシンバル、タンバリン、シェイカー、カウベル、クラベス、ギロ、ゴング、ウィンドチャイム | [VCSL – Versilian Community Sample Library](https://github.com/sgossner/VCSL) | CC0（自由に使用可） |
| タブラ（samples/tabla/） | TablaLab で使用していた Freesound の録音（ID 130404〜130430） | 一般公開する前に Freesound で各録音のライセンスを確認すること |

和太鼓（samples/wa/）は、本物の和太鼓の自由に使える録音が見つからなかったため、近い楽器の CC0 録音を加工して作っています（tools/build_samples.py）。
- 大太鼓：VCSL の Bass Drum 1・2 ＋ バチの当たり音（合成）
- 長胴太鼓：VCSL の Tom 2（スティック）を低くしたもの ＋ バチの当たり音
- 締め太鼓：Virtuosity Drums のティンバレスを高くしたもの
- ふち：Virtuosity Drums のウッドブロックを低くしたもの
- 当たり鉦：VCSL の Anvil（金床）

ジェンベ・ドゥンドゥン・拍子木、ティンバレスのリム／パイラ、各「ミュート」は、自由に使える録音が見つからなかったため、今は合成音です。

録音から MP3 を作り直すときは `tools/build_samples.py` を実行します。
