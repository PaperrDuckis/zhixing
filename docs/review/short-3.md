# Review: short library pieces, level 3 (realia-3, audio-3)

Reviewed: 33 pieces (18 `realia-3`, 15 `audio-3`). 26 changed, 1 replaced, 6 left as they were (lost-turtle, red-sock, slow-postcard, elevator-secret, mom-eight-messages, two-am-baker: readings only where names were lower case).
`--check realia-3` and `--check audio-3`: 0 errors, 0 warnings. No full build was run, so `public/content` still has the old text and the old audio-3-last-three-days piece. The reviewer is a language model, not a native speaker.

## Changes
**Replaced.** `audio-3-last-three-days` repeated `audio-2-last-three-days`. It is deleted; `audio-3-store-closing` (supermarket closing announcement, checkouts, exit, a found pair of glasses) takes its place.

**Too close to another level.** `audio-3-lost-mom` had the same title and central joke as `audio-2-lost-mom` ("he isn't lost, his mom is") and the "Mom is called Mom" line of `audio-1-lost-boy`. New title and two new announcement lines; the cookie ending stays.

**Unnatural Chinese**
- bike-for-sale: 没有颜色 → 掉了一块漆; 新生 → 大一. right-amount: eggs 拿出来 → 放到碗里. two-xiao-wangs: 起个名字.
- seven-mornings: the bet now has 如果. overdue-book: 三十八年前就应该还了. pool-rules: 浅水区, 游泳池边.
- delayed-flight, gate-change, hospital-hotline: 换到 / 换时间 → 改到 / 改时间. museum-thursday: 把闪光灯关了. wrong-suitcase: 千万别弄丢了. watermelon-bridge: 掉得到处都是.

**Didn't look or sound like the real thing**
- hospital-hotline: 预约看病, 人工服务, 取号; callers are no longer 客人.
- parcel-goes-south: tracking lines say 您的快递, not 您的箱子. one-star: 老板回复. water-off: closing apology. shuttle-bus: a.m./p.m. added in both languages; canceled buses 不开.

**Logic**
- lost-and-found-form: staff told the boy to do his homework tonight, but it was in the bag he collects tomorrow.
- parcel-goes-south: Wang Hao was in the shower while Alex was at home; he is now at the gym.
- bike-for-sale: scene moved to late May to fit 下个月毕业. eighth-birthday: the reader is now a classmate's parent.

**Questions**
- right-amount: the option "cooking for one" could be defended; replaced. overdue-book: last question reworded. lost-and-found-form: Chinese question now matches the English.

**Above level.** Unglossed words, share of running text: hotpot-receipt 14% → 7%, right-amount 5% → 2%, two-xiao-wangs 6% → 5% (mostly the name 王), hospital-hotline 6% (mostly the label 广播). Added glosses: 辣 盘 付 汤 软 味道 扫地 抬 厨房 改 人工服务 漆 快递 回复. The total including glossed words is still 13-18%; those words are the point of the texts.

**Endings.** Five no longer end on a joke: parcel-goes-south, cafeteria-comments (reordered), stuck-lift, watermelon-bridge, store-closing.

**English.** gotten, sick, train station, shoe store, fruit store, turn off the faucet.

**Pinyin.** `content/readings/short-3.txt`: capitals for names (小雪, 孟师傅, 小王, 东湖, 人民公园 and others); 再说再见, 谁再说 and 只要一分钟 split correctly.

## Voices
All clearly male labels (司机, 外卖员, 孟师傅, 高先生, 孙先生, 爸爸, 男同事, 男生) already match the male rule in `tools/tts.py` or `voices.json`. Two child labels, 男孩儿 and 女儿, get adult voices. 服务员 and 导游 are female by default, which fits.

## Questions for a native speaker
- hospital-hotline: is 这个星期已经没有时间了 acceptable, or should it be 已经约满了 (above level)?
- parcel-goes-south: is 送错了地方 fine in a tracking message?
- store-closing: is 奶奶 right for students addressing a stranger, or 阿姨?
- cafeteria-comments: is the "shaking hand" joke clear without the English note?
- slow-postcard: is 腿十分钟都站不直 natural?

## Not verified
- Shanghai to Dunhuang takes over four hours by air; a postcard from there takes ten days.
- A bicycle can't be taken on the train (folded or bagged bikes may be allowed).
- Hunan food is often spicier than Sichuan food (a common opinion).
- Elevator cars always have enough fresh air; sitting against the wall is the right advice.
- Blurred vision for several hours assumes pupil-dilating drops.
- Prices, train, flight and bus numbers are invented.
- File name `audio-3-stuck-lift` uses the British word; left, since the id may be linked.
