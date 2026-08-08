<template><div ref="el" class="pie-chart"></div></template>
<script setup lang="ts">
import { ref, onMounted, watch, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
const props = defineProps<{ data: { categoryName: string; count: number; categoryColor?: string; categoryId?: number }[] }>()
const emit = defineEmits<{ 'category-click': [number] }>()
const el = ref<HTMLDivElement>()
let c: echarts.ECharts | null = null
function render(){if(!el.value)return;if(!c)c=echarts.init(el.value);c.setOption({tooltip:{trigger:'item'},series:[{type:'pie',radius:['40%','70%'],data:props.data.map(d=>({value:d.count,name:d.categoryName,categoryId:d.categoryId}))}]});c.off('click');c.on('click',(p:any)=>{if(p.data?.categoryId)emit('category-click',p.data.categoryId)})}
onMounted(render);watch(()=>props.data,render,{deep:true});onBeforeUnmount(()=>c?.dispose())
</script>
<style scoped>.pie-chart{width:100%;height:300px}</style>
