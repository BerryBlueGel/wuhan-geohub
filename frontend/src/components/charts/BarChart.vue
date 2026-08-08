<template><div ref="el" class="bar-chart"></div></template>
<script setup lang="ts">
import { ref, onMounted, watch, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
const props = defineProps<{ data: { districtName: string; count: number; districtId?: number }[] }>()
const emit = defineEmits<{ 'district-click': [number] }>()
const el = ref<HTMLDivElement>()
let c: echarts.ECharts | null = null
function render(){if(!el.value)return;if(!c)c=echarts.init(el.value);c.setOption({tooltip:{trigger:'axis'},xAxis:{type:'value'},yAxis:{type:'category',data:props.data.map(d=>d.districtName),inverse:true},series:[{type:'bar',data:props.data.map(d=>({value:d.count,districtId:d.districtId}))}]});c.off('click');c.on('click',(p:any)=>{if(p.data?.districtId)emit('district-click',p.data.districtId)})}
onMounted(render);watch(()=>props.data,render,{deep:true});onBeforeUnmount(()=>c?.dispose())
</script>
<style scoped>.bar-chart{width:100%;height:400px}</style>
