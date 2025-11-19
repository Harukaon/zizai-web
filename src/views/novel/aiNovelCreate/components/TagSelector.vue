<template>
  <div class="tag-selector">
    <!-- 标签海 -->
    <div>
      <h3 class="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4 text-center">
        从标签海中选择：
      </h3>
      <div class="flex flex-wrap gap-2 justify-center">
        <button
          v-for="tag in filteredTags"
          :key="tag.id"
          @click="toggleTag(tag)"
          :disabled="!isTagSelected(tag) && selectedTags.length >= maxSelection"
          :class="[
            'tag-item',
            isTagSelected(tag) ? 'tag-selected' : 'tag-unselected',
            (!isTagSelected(tag) && selectedTags.length >= maxSelection) ? 'tag-disabled' : ''
          ]"
        >
          <span class="tag-text">{{ tag.name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { Icon } from '@iconify/vue'

const props = defineProps({
  selectedTags: {
    type: Array,
    default: () => []
  },
  maxSelection: {
    type: Number,
    default: 10
  },
  searchQuery: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:selectedTags', 'tags-loaded'])

// 网文标签数据 - 平铺展示
const novelTags = [
  // 基础热门标签
  { id: 'rexue', name: '热血' },
  { id: 'xuanhuan', name: '玄幻' },
  { id: 'chongsheng', name: '重生' },
  { id: 'shuangwen', name: '爽文' },
  { id: 'aiqing', name: '爱情' },
  { id: 'qingchun', name: '青春' },
  { id: 'xiaoyuan', name: '校园' },
  { id: 'dushi', name: '都市' },
  { id: 'gaoxiao', name: '搞笑' },
  { id: 'yanqing', name: '言情' },
  { id: 'xitong', name: '系统' },
  { id: 'xiuxian', name: '修仙' },
  { id: 'fuchou', name: '复仇' },
  { id: 'chuanyue', name: '穿越' },
  { id: 'xuanyi', name: '悬疑' },
  { id: 'yineng', name: '异能' },
  { id: 'nuelian', name: '虐恋' },
  { id: 'tianchong', name: '甜宠' },
  { id: 'xianxia', name: '仙侠' },
  { id: 'xiuzhen', name: '修真' },
  
  // 类型分类
  { id: 'yijie', name: '异界' },
  { id: 'qihuan', name: '奇幻' },
  { id: 'dongfangxuanhuan', name: '东方玄幻' },
  { id: 'yijiedalu', name: '异界大陆' },
  { id: 'yishidalu', name: '异世大陆' },
  { id: 'kehuan', name: '科幻' },
  { id: 'kehuanxuanyi', name: '科幻悬疑' },
  { id: 'wuxia', name: '武侠' },
  { id: 'jiakong', name: '架空' },
  { id: 'jiakongls', name: '架空历史' },
  { id: 'guzhuang', name: '古装' },
  { id: 'gudaiyanqing', name: '古代言情' },
  { id: 'xiandaiyanqing', name: '现代言情' },
  { id: 'dushiyanqing', name: '都市言情' },
  { id: 'dushishenghuo', name: '都市生活' },
  { id: 'dushiyineng', name: '都市异能' },
  { id: 'qingchunxiaoyuan', name: '青春校园' },
  { id: 'weilaisj', name: '未来世界' },
  { id: 'xingji', name: '星际' },
  { id: 'jiujia', name: '机甲' },
  
  // 情感风格
  { id: 'shengji', name: '升级' },
  { id: 'chenzhang', name: '成长' },
  { id: 'fuhei', name: '腹黑' },
  { id: 'moshi', name: '末世' },
  { id: 'qingsong', name: '轻松' },
  { id: 'mofa', name: '魔法' },
  { id: 'lingyi', name: '灵异' },
  { id: 'nvqiang', name: '女强' },
  { id: 'lizhi', name: '励志' },
  { id: 'zhengba', name: '争霸' },
  { id: 'zhanzheng', name: '战争' },
  { id: 'lianai', name: '恋爱' },
  { id: 'wudi', name: '无敌' },
  { id: 'nixi', name: '逆袭' },
  { id: 'xiulian', name: '修炼' },
  { id: 'zongcai', name: '总裁' },
  { id: 'badadong', name: '霸道总裁' },
  { id: 'maoxian', name: '冒险' },
  { id: 'kongbu', name: '恐怖' },
  { id: 'banzhuchilaohu', name: '扮猪吃虎' },
  { id: 'romantic', name: '浪漫' },
  { id: 'aimai', name: '暧昧' },
  { id: 'richang', name: '日常' },
  { id: 'badao', name: '霸道' },
  { id: 'hei_an', name: '黑暗' },
  { id: 'nuewen', name: '虐文' },
  { id: 'weiwan', name: '唯美' },
  { id: 'mengxiang', name: '梦想' },
  { id: 'beishang', name: '悲伤' },
  { id: 'jiqing', name: '激情' },
  { id: 'wenxin', name: '温馨' },
  { id: 'tian', name: '甜' },
  { id: 'tianmi', name: '甜蜜' },
  { id: 'shangxin', name: '伤感' },
  { id: 'manteng', name: '慢热' },
  { id: 'bingjaio', name: '病娇' },
  { id: 'weinu', name: '微虐' },
  { id: 'beiju', name: '悲剧' },
  
  // 角色设定
  { id: 'meinv', name: '美女' },
  { id: 'qinggan', name: '情感' },
  { id: 'jianghu', name: '江湖' },
  { id: 'haomen', name: '豪门' },
  { id: 'youqing', name: '友情' },
  { id: 'yishi', name: '异世' },
  { id: 'hougong', name: '后宫' },
  { id: 'kuaichuan', name: '快穿' },
  { id: 'quanmou', name: '权谋' },
  { id: 'lishi', name: '历史' },
  { id: 'youxi', name: '游戏' },
  { id: 'anlian', name: '暗恋' },
  { id: 'shenghuo', name: '生活' },
  { id: 'tianwen', name: '甜文' },
  { id: 'zhongtian', name: '种田' },
  { id: 'chongwen', name: '宠文' },
  { id: 'qingmeizhuma', name: '青梅竹马' },
  { id: 'wangyou', name: '网游' },
  { id: 'tuili', name: '推理' },
  { id: 'huanxiang', name: '幻想' },
  { id: 'qiyu', name: '奇遇' },
  { id: 'zhandou', name: '战斗' },
  { id: 'yishijie', name: '异世界' },
  { id: 'sangshi', name: '丧尸' },
  { id: 'yinmou', name: '阴谋' },
  { id: 'mori', name: '末日' },
  { id: 'tongren', name: '同人' },
  { id: 'gongdou', name: '宫斗' },
  { id: 'jingsong', name: '惊悚' },
  { id: 'nuexin', name: '虐心' },
  { id: 'gufeng', name: '古风' },
  { id: 'gudai', name: '古代' },
  { id: 'xiandai', name: '现代' },
  { id: 'wuxianliu', name: '无限流' },
  { id: 'youmo', name: '幽默' },
  { id: 'guyan', name: '古言' },
  { id: 'zhiyu', name: '治愈' },
  { id: 'naodong', name: '脑洞' },
  { id: 'qihuan_naodong', name: '奇幻脑洞' },
  { id: 'qinqing', name: '亲情' },
  { id: 'qianshijinsheng', name: '前世今生' },
  { id: 'yuleqian', name: '娱乐圈' },
  { id: 'weilai', name: '未来' },
  { id: 'shashou', name: '杀手' },
  { id: 'xianshi', name: '现实' },
  { id: 'jinhua', name: '进化' },
  { id: 'shenhua', name: '神话' },
  { id: 'dalian', name: '打脸' },
  { id: 'tanxian', name: '探险' },
  { id: 'lunhui', name: '轮回' },
  { id: 'zhichang', name: '职场' },
  { id: 'shengcun', name: '生存' },
  { id: 'baoxiao', name: '爆笑' },
  { id: 'mohuan', name: '魔幻' },
  { id: 'tiancai', name: '天才' },
  
  // 新增标签
  { id: 'xiongdi', name: '兄弟' },
  { id: 'shenmo', name: '神魔' },
  { id: 'fanzhuan', name: '反转' },
  { id: 'guiguai', name: '鬼怪' },
  { id: 'renxing', name: '人性' },
  { id: 'chuanshu', name: '穿书' },
  { id: 'jiushu', name: '救赎' },
  { id: 'mingxing', name: '明星' },
  { id: 'huiyi', name: '回忆' },
  { id: 'shalvguoduan', name: '杀伐果断' },
  { id: 'honghuang', name: '洪荒' },
  { id: 'moshou', name: '魔兽' },
  { id: 'kongjian', name: '空间' },
  { id: 'keji', name: '科技' },
  { id: 'fendou', name: '奋斗' },
  { id: 'huanxiguanjia', name: '欢喜冤家' },
  { id: 'xuesheng', name: '学生' },
  { id: 'shaonian', name: '少年' },
  { id: 'weimian', name: '位面' },
  { id: 'zhuiqihuozangchang', name: '追妻火葬场' },
  { id: 'qingyouduzhong', name: '情有独钟' },
  { id: 'tuanchong', name: '团宠' },
  { id: 'rensheng', name: '人生' },
  { id: 'junshi', name: '军事' },
  { id: 'ganqing', name: '感情' },
  { id: 'shen', name: '神' },
  { id: 'daomu', name: '盗墓' },
  { id: 'jinshouzhi', name: '金手指' },
  { id: 'danvzhu', name: '大女主' },
  { id: 'long', name: '龙' },
  { id: 'nitin', name: '逆天' },
  { id: 'wangye', name: '王爷' },
  { id: 'aihenqingchou', name: '爱恨情仇' },
  { id: 'sanguo', name: '三国' },
  { id: 'qingxiaoshuo', name: '轻小说' },
  { id: 'jiangshi', name: '僵尸' },
  { id: 'jiating', name: '家庭' },
  { id: 'zhuanshi', name: '转世' },
  { id: 'fabao', name: '法宝' },
  { id: 'zhentan', name: '侦探' },
  { id: 'xitongliu', name: '系统流' },
  { id: 'mingyun', name: '命运' },
  { id: 'chaonengni', name: '超能力' },
  { id: 'chuanqi', name: '传奇' },
  { id: 'jianyi', name: '坚毅' },
  { id: 'duanpian', name: '短篇' },
  { id: 'xixuegui', name: '吸血鬼' },
  { id: 'gongting', name: '宫廷' },
  { id: 'wangfei', name: '王妃' },
  { id: 'juqing', name: '剧情' },
  { id: 'yangcheng', name: '养成' },
  { id: 'zhanshen', name: '战神' },
  { id: 'luanshi', name: '乱世' },
  { id: 'wudiliu', name: '无敌流' },
  { id: 'lingqifusu', name: '灵气复苏' },
  { id: 'nuezhao', name: '虐渣' },
  { id: 'guiyi', name: '诡异' },
  { id: 'beipan', name: '背叛' },
  { id: 'chulian', name: '初恋' },
  { id: 'xianhunhoulian', name: '先婚后爱' },
  { id: 'zhaidou', name: '宅斗' },
  { id: 'bianyi', name: '变异' },
  { id: 'jian', name: '剑' },
  { id: 'nue', name: '虐' },
  { id: 'lengku', name: '冷酷' },
  { id: 'rijiushengqing', name: '日久生情' },
  { id: 'gongzhu', name: '公主' },
  { id: 'ai', name: '爱' },
  { id: 'zhaouan', name: '召唤' },
  { id: 'douqi', name: '斗气' },
  { id: 'meinan', name: '美男' },
  { id: 'he', name: 'HE' },
  { id: 'mengbao', name: '萌宝' },
  { id: 'guer', name: '孤儿' },
  { id: 'erciyuan', name: '二次元' },
  { id: 'yuzhou', name: '宇宙' },
  { id: 'yijianzhongqing', name: '一见钟情' },
  { id: 'qiangqiang', name: '强强' },
  { id: 'shouhu', name: '守护' },
  { id: 'danyao', name: '丹药' },
  { id: 'diyirencheng', name: '第一人称' },
  { id: 'pojingchongyuan', name: '破镜重圆' },
  { id: 'nvzun', name: '女尊' },
  { id: 'heidao', name: '黑道' },
  { id: 'dannvzhu', name: '单女主' },
  { id: 'shuangjie', name: '双洁' },
  { id: 'emo', name: '恶魔' },
  { id: 'shenyi', name: '神医' },
  { id: 'fanpai', name: '反派' },
  { id: 'sazhuang', name: '沙雕' },
  { id: 'zhuangbi', name: '装逼' },
  { id: 'xueyuan', name: '学院' },
  { id: 'shengjiilianggong', name: '升级练功' },
  { id: 'hunlian', name: '婚恋' },
  { id: 'feichai', name: '废柴' },
  { id: 'xiuxing', name: '修行' },
  { id: 'majia', name: '马甲' },
  { id: 'feicai', name: '废材' },
  { id: 'nvbannanzhuan', name: '女扮男装' },
  { id: 'hunyin', name: '婚姻' },
  { id: 'nanqiangnvqiang', name: '男强女强' },
  { id: 'nvpei', name: '女配' },
  { id: 'youyi', name: '友谊' },
  { id: 'bianshen', name: '变身' },
  { id: 'anhei', name: '暗黑' },
  { id: 'shengjiiliu', name: '升级流' },
  { id: 'qiusheng', name: '求生' },
  { id: 'yingxiong', name: '英雄' },
  { id: 'wuxian', name: '无限' },
  { id: 'wu', name: '无' },
  { id: 'gushi', name: '故事' },
  { id: 'shalu', name: '杀戮' },
  { id: 'xianyan', name: '现言' },
  { id: 'nvsheng', name: '女生' },
  { id: 'dalu', name: '大陆' },
  { id: 'yivsyi', name: '1v1' },
  { id: 'shangzhan', name: '商战' },
  { id: 'doupi', name: '逗比' },
  { id: 'jishuliu', name: '技术流' },
  { id: 'jizhan', name: '激战' },
  { id: 'zhuiqi', name: '追妻' },
  { id: 'mo', name: '魔' },
  { id: 'daoshi', name: '道士' },
  { id: 'duchong', name: '独宠' },
  { id: 'tiexue', name: '铁血' },
  { id: 'shemi', name: '神秘' },
  { id: 'chuanyueshikong', name: '穿越时空' },
  { id: 'yuanchuang', name: '原创' },
  { id: 'jiandao', name: '剑道' },
  { id: 'tezhongbing', name: '特种兵' },
  { id: 'minguo', name: '民国' },
  { id: 'xuanxue', name: '玄学' },
  { id: 'chuanshuo', name: '传说' },
  { id: 'qunxiang', name: '群像' },
  { id: 'jiazu', name: '家族' },
  { id: 'chuanyuechongsheng', name: '穿越重生' },
  { id: 'aillan', name: '爱恋' },
  { id: 'enyuan', name: '恩怨' },
  { id: 'yingxionglianmeng', name: '英雄联盟' },
  { id: 'yihan', name: '遗憾' },
  { id: 'baiyueguang', name: '白月光' },
  { id: 'changsheng', name: '长生' },
  { id: 'diwang', name: '帝王' },
  { id: 'xiyou', name: '西游' },
  { id: 'zhibo', name: '直播' },
  { id: 'jingling', name: '精灵' },
  { id: 'zhuanqing', name: '专情' },
  { id: 'gui', name: '鬼' },
  { id: 'shitu', name: '师徒' },
  { id: 'jueqi', name: '崛起' },
  { id: 'shiyi', name: '失忆' },
  { id: 'xian', name: '仙' },
  { id: 'yaoguai', name: '妖怪' },
  { id: 'dongfang', name: '东方' },
  { id: 'shuangqiang', name: '双强' },
  { id: 'ruankehuan', name: '软科幻' },
  { id: 'shehui', name: '社会' },
  { id: 'huoying', name: '火影' },
  { id: 'yule', name: '娱乐' },
  { id: 'xiaohua', name: '校花' },
  { id: 'xueba', name: '学霸' },
  { id: 'bazong', name: '霸总' },
  { id: 'lianggong', name: '练功' },
  { id: 'shehuipaixuanyi', name: '社会派悬疑' },
  { id: 'zhuanqian', name: '赚钱' }
]

// 检查标签是否被选中
const isTagSelected = (tag) => {
  return props.selectedTags.some(selectedTag => selectedTag.id === tag.id)
}

// 移除重复标签并过滤
const uniqueTags = computed(() => {
  const seen = new Set()
  return novelTags.filter(tag => {
    if (seen.has(tag.name)) {
      return false
    }
    seen.add(tag.name)
    return true
  })
})

// 过滤后的标签（基于搜索）
const filteredTags = computed(() => {
  if (!props.searchQuery.trim()) {
    return uniqueTags.value
  }
  
  return uniqueTags.value.filter(tag =>
    tag.name.toLowerCase().includes(props.searchQuery.toLowerCase())
  )
})

// 切换标签选择状态
const toggleTag = (tag) => {
  if (isTagSelected(tag)) {
    // 取消选择
    const newTags = props.selectedTags.filter(selectedTag => selectedTag.id !== tag.id)
    emit('update:selectedTags', newTags)
  } else {
    // 添加选择
    if (props.selectedTags.length < props.maxSelection) {
      const newTags = [...props.selectedTags, tag]
      emit('update:selectedTags', newTags)
    }
  }
}

// 在组件挂载时向父组件传递所有标签
onMounted(() => {
  emit('tags-loaded', uniqueTags.value)
})
</script>

<style scoped>
.tag-item {
  @apply relative px-3 py-1.5 text-sm font-medium rounded-full border-2 
         transition-all duration-200 ease-in-out transform hover:scale-105
         flex items-center space-x-1 min-h-[32px];
}

.tag-unselected {
  @apply bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 
         border-gray-200 dark:border-gray-600
         hover:bg-gray-100 dark:hover:bg-gray-700 
         hover:border-gray-300 dark:hover:border-gray-500
         hover:shadow-sm;
}

.tag-selected {
  background-color: #4D5562;
  @apply text-white border-gray-600 shadow-md hover:shadow-lg;
  border-color: #4D5562;
}

.tag-selected:hover {
  background-color: #5a6470;
}

.tag-disabled {
  @apply opacity-50 cursor-not-allowed hover:scale-100 hover:shadow-none;
}

.tag-text {
  @apply flex-1;
}



/* 响应式调整 */
@media (max-width: 640px) {
  .tag-item {
    @apply text-xs px-2 py-1 min-h-[28px];
  }
}
</style>
