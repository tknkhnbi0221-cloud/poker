# Razz 3rd Street ハンドレンジ（精緻化版）

公開されている戦略記事と、自作のモンテカルロ・シミュレーション（`tools/razz-sim/`）をもとにまとめた。

- **勝率**: 「3枚とも8以下」のレンジ相手に、ヘッズアップで7th Street まで行った時の勝率
- **シミュレーションの検証**: 公開値と一致することを確認済み
  - A-2-3 vs 6-7-8 は 59.9%（Card Player の公開値は 59.6%）
  - A-2-K vs 6-7-8 は 32.4%（同 32.6%）
  - A-2-6 vs 4-5-6 は 52.9%（同 53%）

## 1. ハンドの段階

| 段階 | ハンド | 勝率（8以下レンジ相手） |
|---|---|---|
| S | 5ハイと6ハイ（A-2-3 〜 6-5-4） | 52〜56% |
| A | 7ハイ（7-3-A 〜 7-6-5） | 49〜52% |
| B | スムーズな8（8 と 5以下2枚：8-2-A, 8-5-4 など） | 46〜48% |
| C | 8-6-x、ラフな8（8-7-x）、スムーズな9（9-2-A 〜 9-5-4） | 41〜45% |
| D | ラフな9（9-7-x, 9-8-x）、10-x-x | 33〜40% |
| E | J-x-x、低いペア（A-A-2: 31%）、K-x-x（K-2-A: 30%） | 30%前後 |

**シミュレーションで分かったこと**

- **一番高いカードで、勝率がほぼ決まる。** 下の2枚の差は小さい。
  - 例: 7-3-A と 7-6-5 の差は約3%。7ハイと8ハイの境目は約3%。
- **8-7-x は 9-2-A とほぼ同じ強さ。** 「8以下なら参加」は粗い基準で、ラフな8はスムーズな9と同じ扱いでよい。
- **ベビーカード（A〜5）のペアは J-x-x と同程度。** 1枚が高いカードの手（K-2-A）とほぼ同じ価値。
- **3枚とも低い手同士は、勝率がとても近い。**
  - 6-5-4 vs A-2-3 は 47%（Owen は「約45%」と発言）。
  - A-2-3 を、ホールデムのAAのように扱ってはいけない。

## 2. 見えているカードによる補正（A-3-6, 3-5-7, 2-5-8 で計算）

| 見えているカード | 1枚あたりの影響 |
|---|---|
| 死に札: 自分が持っていない A〜8 が他人の表に出ている | **約 −1%**（6枚で約 −6%） |
| 重複: 自分と同じランクが他人の表に出ている（自分がペアになりにくくなる） | **約 +2.5%** |
| 9〜K が見えている | ほぼ影響なし |

- **重複の効果は死に札より大きい。** 重複が2枚あれば、段階が1つ上がるくらい変わる。
  - Krieger の例: 7-5-A vs 4-2-5 は、重複0枚で 46.7%、重複3枚で 52.0%（記事では「約53%」）。
- 死に札だけを数えて重複を見ないと、判断を誤る。

## 3. 状況別の判断

### 前が全員降りた時（自分が最初に参加する）

- **A段階以上: コンプリート。**
  - 7ロー以上は、表に7が出ていてもコンプリート（Adams）。
  - 後ろに低いドアが3人以上いる時は、トーナメントならリンプも選べる（Shaw: 「後ろに低いカードが3枚以上ならリンプ、2枚以下ならコンプリート」）。
- **B・C段階: 後ろの低いドアが1人以下ならコンプリート。**
  - 死に札が多いラフな7は、早い位置なら降りる（Adams の例）。
- **D段階以下（スチール）: 次のどちらかを満たす時だけ。**
  - 自分のドアが低く、後ろが全員 T〜K を見せている → 伏せ札が悪くてもスチールしてよい（Krieger）
  - 後ろに良いドアがいる → 伏せ札にもう1枚良いカードがある時だけスチール（Krieger）
- **スチールの勝率**: 「1枚以上5以下」のスチールレンジ相手なら、6-7-8 で約64%、2-5-9 で約62%、A-3-T で約57%。

### 前でコンプリートが入った時

- **基本はコール。** 3ベットするのは次の場合（Devonshire）。
  - 相手がスチールの可能性が高い
  - リンパーを追い出したい
- **3枚とも6以下（S段階）は3ベットして、ヘッズアップにする**（PokerNews）。
- **スチール位置からのコンプリートに対しては、3枚8以下で3ベット**（PokerNews）。
- **複数回のレイズ（4ベット以上）は、マルチウェイで3枚ホイールの時だけ。** ヘッズアップで何度もレイズすると手が透けて、相手が追いかけるのに十分なポットにしてしまう（Behr）。
- **相手が強い時の勝率**: 3枚とも7以下の強いレンジ相手だと、2-4-7 でも 49%、3-5-8 は 44%、6-7-8 は 41%。

### 自分がブリングインの時（表は高いカード）

- 表に高いカードがある手（K-2-A など）の勝率は次のとおり。
  - 3枚8以下のレンジ相手: **約29%**
  - スチールレンジ相手: **約44%**
- **よほど条件が良くない限り降りる**（PokerNews）。
- 守るのは次の条件がそろった時。
  - スチール位置からのコンプリート
  - 伏せ札2枚が両方5以下
  - 死に札が少ない

## 4. 4th Street で崩れることを前提にする

- A-2-3 に K、6-7-8 に 5 が来ると、A-2-3 の勝率は **33.7%** まで落ちる（Devonshire）。
- 3rd Street でコールだけの時: 自分が悪いカード、相手が良いカードを引いたら降りる。
- 3rd Street で3ベットした時: ポットが大きいので続ける。

## 出典

- [PokerNews – Strategy Vault: Playing Third Street in Razz (Ashley Adams)](https://www.pokernews.com/strategy/strategy-vault-razz-third-street-3328.htm)
- [PokerNews – Starting Hands and Dead Cards in Razz](https://www.pokernews.com/strategy/razz-starting-hands-dead-cards-5785.htm)
- [PokerNews – Playing Three-card Wheels in Razz (David Behr)](https://www.pokernews.com/strategy/three-card-wheels-in-razz-6173.htm)
- [PokerNews – Make Razz Great Again (Adam Owen, Ian Shaw)](https://www.pokernews.com/strategy/make-razz-great-again-adam-owen-ian-shaw-25033.htm)
- [PokerNews – Talking HORSE with Lou Krieger: Razz Hands](https://www.pokernews.com/strategy/talking-horse-with-lou-krieger-vol-11-razz-hands-6923.htm)
- [PokerNews – Tips for the Razz Round in Mixed Games](https://www.pokernews.com/strategy/razz-tips-horse-mixed-games-24854.htm)
- [Card Player – I Wish I Knew Then What I Know Now: Razz (Bryan Devonshire)](https://www.cardplayer.com/cardplayer-poker-magazines/66227-greg-raymer-26-3/articles/21052-i-wish-i-knew-then-what-i-know-now-razz)
- [Card Player – 2-7 Razz（A-5 Razz の比較を含む）](https://cardplayer.com/poker-news/26855-a-better-way-to-play-razz-2-7-stud-lowball-explained)
