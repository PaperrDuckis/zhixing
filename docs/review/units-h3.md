# Review: units h3-01 to h3-20

Lines read: all 2,597 lines in the 20 unit files, plus the generated reading of every token containing a common polyphone. About 595 lines changed, roughly 175 of them in the Chinese (many of those only add accepted translations). `node tools/build-content.mjs --check h3`: no errors, no warnings. This is a machine review; `reviewed: no` still applies.

## Facts and continuity
| Unit | Before → after | Reason |
|---|---|---|
| 04, 16, 20 | 周经理 "he/his", 他喜欢听…, 他的办公室, 跟着他 → she/her, 她 | Settled fact: 周经理 is a woman |
| 05 | 我已经写了三遍了 → 两遍 | He has only filled in the form twice at that point |
| 05 | 我们给您发了一个号码，您收到了吗？ → 我们马上给您发一个验证码，收到以后告诉我 | 号码 is not a code, and he hadn't given a number yet; Alex's reply adjusted |
| 05 | 每年九月都有很多同学问我…去年我… → 常常有同学问我…我刚来的时候… | Didn't fit how long Sophie has been in Shanghai |
| 08 | Email: 昨天…再休息两天…下星期一回去；exam 下星期三 → 星期四…再休息几天…下星期我想再请两天假，星期三回去；exam 下星期四 | "Two more days, back Monday" didn't add up, and Yuxin couldn't have come "every day" after one day |
| 08 | Quiz option 半天 → 一天 (how long did he sleep?) | Eight hours can loosely be 半天, so there were two defensible answers |
| 10 | 这个季节跟上海的夏天一样 → 这跟我们东北的夏天一样！ | The comparison was the wrong way around for 16 degrees |
| 10 | 这个季节，上海有一种东西… → 上海有一种春天吃的东西，比西瓜更好吃，过几天就没有了 | 青团 is an April food; the scene is in May. Kept because the h3-10 lesson uses it |
| 12 | 八个同学，他们都说来 / 十个人 → 七个都说来 / 九个人; scene "seven yeses" | In the chat David plainly declines |
| 12 | Classmate 小吴 → 小黄 | 小吴 is the receptionist at 新月家居. "Li"/"Ming" → Xiaoli/Daming |
| 13 | 星期四晚上 → 星期三晚上 | The presentation is next day; no class on Fridays |
| 15 | Scene "an apron" → "a flowered towel"; 吃了一年面 → 快一年 | Matches the story; it has been about ten months |
| 18 | …正在宾馆的房间里 → 刚到北京的宾馆。苏菲在房间里打开了箱子 | Read as if they shared a room |
| 18 | 那家小饭馆 → 宾馆旁边的小饭馆 | "That" restaurant had never been mentioned |

## Unnatural or wrong Chinese
| Unit | Before → after | Reason |
|---|---|---|
| 01 | 一个药店 → 一家药店 | Measure word |
| 01 | 看好了马上就能搬进来 → 满意的话，马上就能搬进来; 想看房子的人 → 想看房的话 | Normal listing wording |
| 01 | Title 找房子：… → 出租：…两室一厅 | The landlord wrote it; 找房子 is the tenant's side |
| 01 | 我到三层再说 → 到了三层再说; 房子已经没有了 → 那套房子已经没了; 一个灯 → 房间的灯 | Idiom; measure word avoided |
| 02 | 你先把它们洗干净 → 把碗和盘子洗干净 | 它们 for dishes is translationese |
| 02 | 我的腿都不是我的了 → 我觉得腿都不是自己的了; 做不完 → 搬不完 | Set phrase; right verb |
| 02 | 他做菜挺好吃的 → 他做的菜挺好吃的，就是做得… | Subject mismatch |
| 03 | 告诉别人 → 告诉对方; 写了名字的不能吃 → 写了名字的，别人不能吃 | Meaning |
| 04 | 我们要的人，七月和八月得每个工作日都能来 → 七月和八月，每个工作日都得来 | Clumsy; 得 and 能 clash |
| 04 | 走进了卫生间的门 → 走错了门，进了卫生间; 一起想怎么办 → 一起想办法 | Idiom |
| 05 | 看了三次 → 三遍; 表写一下 → 填一下; 银行只认得 → 只认; 连上 → 绑到 | 遍 is this unit's own point; real bank wording |
| 06 | 把手机放下来 → 收起来; 车出发了 → 他们终于出发了; 走错了火车站 → 去错了 | Collocation |
| 07 | 都看不见你了 → 好几天没看见你了; 检查过电了吗 → 是不是家里的电有问题; 没有人回答 → 回复 | Collocation |
| 07 | 看到您的问题我们很着急 → 真对不起，给您添麻烦了; 总是自己关 → 开着开着就自己关了 | What customer service, and a customer, would say |
| 07 | Evidence line quoted 叫个不停; the text says 叫半天 | Misquote |
| 09 | 五公里跑昨天结束 → 昨天举行; 春天的 → 春季; 同学和老师 → 学生、老师和他们的家人 | Headline wording; the youngest runner is seven |
| 09 | 认得了一位美国同学 → 认识了; 开羽毛球比赛 → 举行; 写下自己的名字 → 报名; 骑到教室 → 骑车到教室 | Word choice |
| 10 | 又凉快又干净 → 又凉快又不下雨; 手都不动了 → 手都冷得动不了 | Meaning; potential form needed |
| 11 | 我前几年教初中历史 → 我刚工作那几年 | 前几年 means "a few years ago", not "my first few years" |
| 11 | 怎么认为 → 是怎么想的; 没认识够这个城市 → 这个城市我还没看够; 再选择 → 再决定; 很容易选择 → 很容易选 | Ungrammatical or stiff |
| 13 | 我以为林安写 → 我以为是林安写呢; 有了 → 拍到了; 这个题 → 这道题; 请回答“收到” → 请回复 | Idiom, measure word |
| 14 | 照上 → 照进去; 你还用它照相了 → 照相呢; 把灯关掉 → 关掉闪光灯 | Complement; ongoing action; "flash" |
| 15 | 音乐太大声了 → 音乐声音太大了; 放学以后 → 下课以后; 夏天晚会 → 夏季晚会 | 放学 is for schoolchildren |
| 15 | 或 example with pencil → 蓝色或黑色的笔; 一两天或三天 → 今天或明天; 您来或者不来… → 您能来的话，请告诉我一声 | Odd collocation; rude to a teacher |
| 16 | 常常帮我忙 → 帮了我很多忙; 冷饮料 → 喝饮料; 同事中不应该问什么 → 不应该问同事什么 | It is his first day; grammar |
| 17 | 用着耳机 → 戴着耳机; 打球 → 拍球; 我下楼拿几把来 → 我下楼去拿几把; 拿东西吃 → 找东西吃 | Verb choice |
| 18 | 大房子 → 一座大殿 | A palace hall |
| 19 | 嘴张开了，又关上了 → 张开嘴，又闭上了; 没有以后的工作 → 这个工作没有前途; 要去外国了 → 要出国了 | Collocation |
| 20 | 到新年结束 → 干到新年; 想得到这句话 → 想得到这个机会; 只在书上看客人 → 了解客人 | Ambiguous / unidiomatic |

## `fix` pairs replaced
- 03 这不是你的手机？ is fine as a spoken question → 不是这你的手机吗？ (word order). 今天该你打扫吧房间 → 今天打扫该你了.
- 06 三百米元 → 三百个米. 11 我去年毕业如果… → 你有时间如果…. 18 两回次 → 我两回去过北京. The old errors were ones no learner makes.

## English
- British → American throughout: apartment, elevator, Mom, soccer, color, pants, sneakers, takeout, semester, math, grades, movie, sick, in the hospital, call, restroom, lines, "practice" as a verb, "July 1" dates, punctuation inside quotes.
- Mistranslations: 02 "Should I take off my shoes" → "change"; 02 "by nightfall" → "at nine in the evening"; 02 "bedroom" → "room" to match the answer.
- Hedged: 05 capital letters on bank forms ("usually"); 06 scan or show a passport at the gate; 17 not returning a bowl empty ("many people feel").

## `translate`
Obvious alternatives added in every unit, e.g. 我来晚了 (04), 只好等 (06), 轮到谁 (03), 要么…要么… (15), 看到/听到 (18), 待到/留到新年 (20).

## Readings (`content/readings/rev3.txt`)
貉 mò → hé; 有的人家 rénjia → rénjiā; 打得过 and 过冬天 guo → guò; 再干几个月 / 干到新年 gān → gàn; capital Wáng and Liú in 王阿姨 and 刘经理.

## For a human native speaker
- 青团 still on the table in mid-May (10): believable with the new line, or change it here and in the lesson?
- 客人 for a brand's customers (04, 16): 顾客 is more exact but is a level 4 word.
- 李老师's joke that 坏包子 sounds like a wicked bun (08): some speakers say 坏包子 without noticing.
- 间间都朝南 (01) and 遍遍都哭 (05): correct, but 每间 / 每遍 are commoner in speech.
- 看来你也会不说话 (19): is the joke clear?
- 貉 is hé in dictionaries; háo is also heard in some compounds and regions. Check what Shanghai residents say.
- Lessons h3-12, h3-15 and h3-20 say "Mr. Li"; the units say "Professor Li".
