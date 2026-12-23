# Review: level 2 and 3 stories

Scope: all 21 files `content/library/story-2-*.txt` and `story-3-*.txt` (the 17 long new ones plus `2-dumplings`, `2-red-umbrella`, `3-eleven-and-a-half`, `3-two-zhang-weis`).
Every line was read. This was an AI edit, not a review by a human native-speaking editor, so `reviewed: no` should stay.
`node tools/build-content.mjs --check story-2` and `story-3`: no errors, no warnings.

## Plot and logic
| File | Before → after | Why |
|---|---|---|
| 2-fourth-floor-light | 不要去四楼 → 不要去教学楼的四楼; 没穿鞋 → 进门以后，我们把鞋放在门口 | The building was never named, and the girls seemed to walk across campus barefoot. Question 2 and its explanation were updated. |
| 2-left-shoes | added 我到得太早了，不好意思上楼，就在小文家楼下走了两个小时。 | Mr. Ma had no time to hold his meeting and eat the cake before the suitcase was opened. |
| 2-left-shoes | 您是不是找不到箱子了？ → 您是不是拿错箱子了？ | The caller knows the cases were swapped. |
| 2-do-not-answer | 我告诉她 → 我小声告诉她 | The father is standing next to them. |
| 2-red-pen-letters | 搬到新家一年了 → 快一年了 (speak) | They move after September, so by the next 6 September it is under a year. |
| 2-thirty-two-floors | 明天早上你不用回来拿手机了 → 星期一早上… (speak) | The story is set on a Friday. |
| 2-wednesday-cat | 上个月，我和面包去看医生 → 有一天，我带面包去看医生 | Three weeks plus a month of notes cannot fit after "last month"; 带 is the right verb. |
| 2-dumplings | 没有开灯 → 开了一个小灯 | Her clothes and face are recognizable on the video. |
| 3-old-coat | 这话也对 moved up to follow 所以寄来了 | It answers that line; the phone-call paragraph had come between them. |
| 3-second-place | added 我们加了微信，就各自回家了 | She messages him that night, but they had never exchanged contacts. |
| 3-sleeper-doctor | added 我请他吃了一块糖 | The old man later asks for "the candy you gave me", which had never been mentioned. |
| 3-eleven-and-a-half | 那时候房子不够住… → 阿力还没回答，他又说：… | Two untagged speeches in a row by the same person. |
| 3-wonton-number | 白天还好，他说 → 他又说 | Same problem. |

## Chinese wording
| File | Before → after | Why |
|---|---|---|
| 2-breakfast-spy | 早饭店 → 早餐店 | 早饭店 is not the usual word. |
| | 从来不说话 → 从来不跟对方说话 | Read as if the owners were silent people. |
| | 拿着我的包子 → 手里拿着我的包子 | Clearer picture. |
| | 给你吃包子做什么 → 给你包子吃做什么 | Natural order. |
| | 肉放得很多，我数了 → 放了很多肉。我数了数 | Natural phrasing. |
| | 为什么给“我”吃的不要钱？ → 他们给“我”吃东西，为什么不要钱？ | The question was hard to parse. |
| | 不好意思自己说话 → 不好意思跟对方说话 | The answer option did not say what was meant. |
| 2-do-not-answer | 上面有三个大字 → 手机上有… | 上面 had no clear reference. |
| | 他说是男朋友，我就… → 如果他说是… | Read as a fact, not a condition. |
| | 火车站离我不远 → 我离火车站不远 | 离 plus a person needs 这儿/那儿. |
| | 这是家里的鸡 → 这是家里的鸡下的 | He is talking about the eggs. |
| | 她拿过来一个包 → 从她爸爸手里拿过来一个包 | Clearer action. |
| 2-fourth-floor-light | 我不觉得这是真的 → 我不相信 | Translationese. |
| | 拿着我的手，我的手很疼 → 拉着我的手，我的手都疼了 | 拿 is wrong for holding a hand. |
| | 给我打电话，爷爷，… → 给我打电话：‘爷爷，…’ | Quoted speech was unmarked. |
| | 送给我们三个人一人一张纸 → 送给我们一人一张纸 | Clumsy repetition. |
| 2-left-shoes | 比我大，也比我不爱说话 → 比我胖，也比我更不爱说话 | 比我大 means "older", not "bigger". |
| | 拿起来一只 → 拿起一只; 他的后面 → 他后面 | Natural forms. |
| | 看着地 → 看着自己的脚 | 看着地 is incomplete. |
| | 那个男孩儿 → 那个年轻人 (speak) | He is an adult. |
| | 大经理 → 商场经理 (collocation) | Not a real collocation. |
| 2-milk-at-three | 三点到四点走得最慢 → 三点到四点，时间走得最慢 | The subject was missing. |
| | 时间也累了 → 好像时间也累了 | Smoother image. |
| | 在桌子上放下牛奶 → 放下牛奶 | Awkward without 把. The quote was updated. |
| | 扫路 → 扫马路 | The usual word for street sweeping. |
| | 几天没来 → 好几天没来 | Without 好 it reads as a question or as "a few". |
| | 喝完了他的牛奶 → 喝完了牛奶; 拿着东西 → 拿了一个东西 | Unneeded possessive; vague object. |
| | Questions: 第二杯他怎么了 → 第二杯呢; 开始觉得 → 一开始觉得; 买牛奶的钱太多了 → 给的钱太多了; 谢谢“我”的牛奶 → 谢谢“我”给她牛奶 | Unnatural or misleading. |
| 2-red-pen-letters | 没有一封寄出去了 → 一封也没寄出去 | 没有 and 了 clash. |
| | 你也没拿伞。那天我有伞 → 的那天，你也没带伞。我有伞 | 带伞 is idiomatic. |
| | 坐在一张桌子前面吃饭 → 在一张桌子上吃饭 | Natural phrasing. |
| | 拿出来一支红笔 → 拿出一支红笔 | Natural phrasing. |
| 2-thirty-two-floors | 我不知道我有… → 我都不知道自己有… | Natural emphasis. |
| | 在楼下等我们二十分钟了 → 等了我们二十分钟了 | Missing 了 with a duration. |
| 2-wednesday-cat | 就是一个大面包 → 就像…; 我还想 → 我还以为 | Comparison; mistaken belief. |
| | 看了三次 → 三遍; 一个小椅子 → 一把 | Measure words. |
| | 放在脖子上 → 挂在脖子上 | A note would fall off. |
| | 运动衣 → 运动服; 也往车上跑 → 也跑上了车; 睡完了 → 睡够了 | Natural words; completed action. |
| | 他怎么都不来我家 → 每个星期三他都不来我家，为什么 | 怎么都 read as "no matter what". |
| | 不认识我们 → 好像不认识我们 | The narrator can only infer it. |
| 2-dumplings | 晚上一点 → 夜里一点 | 晚上 does not go with 1 a.m. |
| | 做饭的时候有事 → 出事 (text, option, quote) | 有事 means "busy". |
| 3-back-seat | 骑到了一棵树上 → 撞到了一棵树上 | It said she rode up onto the tree. |
| | 一张医院的纸 → 检查单 (speak) | Precise word. |
| 3-blank-button | 拿手的地方 → 手拿的地方 | 拿手 means "good at". |
| 3-eleven-and-a-half | 想看看白天的那个窗户 → 想看看那个窗户白天是什么样子 | Translationese. |
| 3-fridge-thief | 一分钱也没错过 → 没算错过 | Read as "never missed a cent". |
| | 把里面的菜换了 → 把两个饭盒里的菜换了一下 | Makes the swap clear. |
| | 没有放多 → 没放多 | Spoken form. |
| 3-old-coat | 一个人坐着一位老先生 → 坐着一位老先生，只有他一个人 | Ungrammatical. |
| | 我买的…看到了这个 → 在二手店买的…发现了这个 | Explains why a stranger has her coat. |
| | 同一个中学 → 同一所中学; 那里的冬天二十五度 → 那里冬天也有二十五度 | Measure word; missing verb. |
| 3-parrot | 学了一种…那不是话，很高，很长 → 又学了…不是说话，声音又高又长 | Choppy and unnatural. |
| | 脸红了一点儿 → 脸有点儿红了 | Natural phrasing. |
| | 两条街，有一家很小的牙科 → 两条街的地方，有一家很小的牙科诊所 | 牙科 is a department, not a shop. |
| | 跟鹦鹉说的一样 → 学的一样; 找警察 → 报警 (speak) | The bird imitates her; standard term. |
| 3-second-place | 打算跑两个小时 → 打算用两个小时跑完 | Goal time, not duration. |
| | 跟她一样快了 → 追上了她 | He draws level. |
| 3-sleeper-doctor | 坐夜里的火车 → 坐夜车; 苹果是一种工作 → 吃苹果是一份工作 | Natural word; logic and measure word. |
| | 一位客人生病 → 一位旅客; 车上的服务员 → 列车员 | Railway usage. |
| | 您什么时候知道 → 您是什么时候知道…的 | 是…的 was incomplete. |
| 3-third-or-fourth-floor | 带到…一张桌子 → …桌子旁边; 见过她十五分钟 → 认识她一共才十五分钟 | Missing locative; 见过 does not take that duration. |
| | 一桌一桌地走 → 一桌一桌地敬酒 | The actual wedding custom and verb. |
| 3-wonton-number | 不会煮坏了 → 我不再煮坏了; 马上来 → 马上就来 | Clear subject; natural reply (also fixes the pinyin grouping). |
| | 我以为没有人接，我听一听… → 我以为不会有人接，就想听听… | Tense and connection. |

## English
- British usage changed to American throughout: mum, flat, lift, ring/rang (phone), railway station, metro, carriage, trousers, maths, primary school, takeaway, sweets, plaster, spring onion, coriander, post, estate, at weekends, ill, -our/-ise/-re spellings, `Mr`/`Dr` without a period, day-month dates, and punctuation outside closing quotes.
- 橘子 is now "tangerine", not "orange" (2-milk-at-three).
- 有一个问题 was translated "two things wrong with me"; now "I have a problem" (3-third-or-fourth-floor).
- 两斤 is "two pounds". Fever and weather temperatures are in Fahrenheit. Race distances and 六公斤 stay metric.
- 谢老师 is "Ms. Xie", not "Miss": she is a widow with a daughter.

## Questions
Each question was checked for exactly one supported answer. No answer key was wrong; the wording fixes are listed above.

## Pinyin (`content/readings/rev-st23.txt`)
- Wrong readings fixed: 学校对面 (xuéjiào), 睡觉 (shuìjué), 参加 (shēnjiā), 数了数 and 数钱 (shù), 得第一名 (děi), 一桌一桌地 (dì), 算错过 (cuòguò), 扣子 (zǐ), 外婆家 (jia), 给谁 (shuí, made consistent with shéi).
- Surnames that were still lowercase in some sentences: 何, 唐, 崔, 谢, 赵, 郑, 林, 李, 王, 沈, 秦, 张.

## For a human to decide
1. Given names and nicknames are still lowercase in pinyin (xiǎo yún, dà shān, měi měi). This is project-wide and best fixed in `tools/lang.mjs`.
2. 2-wednesday-cat moves from 它 to 他 once the cat has human names. It looks deliberate, so it was kept; a learner may need a note.
3. 3-third-or-fourth-floor: the bride's mother welcomes a male "university classmate" although her daughter went to a women's college. Only the speaking model explains it.
4. 3-blank-button leaves the returned umbrella unexplained. Kept as intended.
5. Some corrections use words above the story's level (早餐, 挂, 够, 诊所, 列车员, 敬酒, 检查单). Natural wording was preferred; none are in the word lists.
6. 3-eleven-and-a-half was being edited by someone else during this review (wontons became chicken noodle soup, 平安里 became 长福里). The current version was checked, but its author should confirm it.
7. A native reader should judge the humor and the endings; none of the endings was changed.
