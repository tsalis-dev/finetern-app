import React,{useCallback,useRef,useState} from 'react';
import {Text,View,FlatList,ScrollView,Pressable,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import api from '../../api/axiosClient';
import ScreenHeader from './ScreenHeader';
import PrimaryButton from './PrimaryButton';
import AppIcon from './AppIcon';
import {applicationStatuses} from '../../utils/recruitment';
import {borderRadius,colors,spacing,typography} from '../../utils/theme';

const schoolSummary = [['total', 'Total lamaran'], ['pending', 'Menunggu'], ['accepted', 'Diterima']];
const applicationDate = new Intl.DateTimeFormat('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});

function SchoolApplicationCard({item,onPress}) {
  const status = item.status_lamaran;
  const finished = status === 'rejected' || status === 'withdrawn';
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Buka rincian lamaran"
      style={({pressed})=>[styles.schoolCard,pressed&&styles.pressed]} onPress={onPress}>
      <View style={styles.studentRow}>
        <View style={styles.studentIcon}><AppIcon name="user" size={21}/></View>
        <View style={styles.studentIdentity}>
          <Text style={styles.studentName}>{item.profile?.nama_lengkap || 'Identitas siswa tidak tersedia'}</Text>
          {item.profile?.kelas?<Text style={typography.bodyMedium}>{item.profile.kelas}</Text>:null}
        </View>
        <AppIcon name="next" size={18} color={colors.textMuted}/>
      </View>
      <View style={styles.schoolVacancy}>
        <Text style={typography.titleSmall}>{item.vacancy.title}</Text>
        <Text style={typography.bodyMedium}>{item.vacancy.nama_industri}</Text>
      </View>
      <View style={styles.schoolCardFooter}>
        <View style={[styles.statusPill,status==='accepted'&&styles.acceptedPill,finished&&styles.finishedPill]}>
          <Text style={[styles.statusPillLabel,status==='accepted'&&styles.acceptedLabel,finished&&styles.finishedLabel]}>
            {applicationStatuses[status]}{item.legacy?' · Data lama':''}
          </Text>
        </View>
        <Text style={typography.bodySmall}>{applicationDate.format(new Date(item.applied_at))}</Text>
      </View>
    </Pressable>
  );
}

export default function ApplicationListScreen({navigation,route,mode='student',back=false,embedded=false}) {
  const [status,setStatus]=useState(''),[data,setData]=useState({items:[],summary:null}),[busy,setBusy]=useState(true),[error,setError]=useState(''),[hasMore,setHasMore]=useState(false);
  const school = mode === 'school';
  const generation=useRef(0),vacancyId=route.params?.vacancyId;
  const load=useCallback(async(offset=0)=>{
    const current=++generation.current;setBusy(true);setError('');if(!offset)setData(previous=>({...previous,items:[]}));
    try {
      const response=await api.get('/applications/'+(mode==='industry'?'industry':mode==='school'?'school':'mine'),{params:{offset,status:status||undefined,vacancyId}});
      if(current!==generation.current)return;
      setData(previous=>({...response.data,items:offset?[...previous.items,...response.data.items]:response.data.items}));setHasMore(response.data.items.length===20);
    } catch(failure){if(current===generation.current)setError(failure.message);}
    finally{if(current===generation.current)setBusy(false);}
  },[mode,status,vacancyId]);
  useFocusEffect(useCallback(()=>{load();return()=>{generation.current++;};},[load]));
  return <SafeAreaView style={styles.safe} edges={embedded?[]:school?['top','left','right','bottom']:['top','left','right']}>
    {!embedded?<ScreenHeader title={mode==='industry'?'Pelamar':school?'Lamaran siswa':'Lamaran saya'} subtitle="Pantau status dan catatan seleksi." onBack={back?()=>navigation.goBack():undefined}/>:null}
    <FlatList data={data.items} keyExtractor={item=>String(item.id)} contentContainerStyle={styles.content} refreshing={busy} onRefresh={()=>load()}
      ListHeaderComponent={<View style={[styles.header,school&&styles.schoolHeader]}>
        {school?(data.summary?<View style={styles.schoolSummary}>
          {schoolSummary.map(([key,label])=><View key={key} style={styles.schoolMetric}>
            <Text style={styles.metricValue}>{data.summary[key]}</Text>
            <Text style={styles.metricLabel}>{label}</Text>
          </View>)}
        </View>:null):<Text style={styles.body}>Total {data.summary?.total||0} · Menunggu {data.summary?.pending||0} · Diterima {data.summary?.accepted||0}</Text>}
        {mode==='student'?<Text style={styles.body}>Buka lamaran untuk membaca catatan seleksi atau menarik lamaran yang masih aktif.</Text>:null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={school?styles.schoolFilters:styles.filters}>
          {[['','Semua'],...Object.entries(applicationStatuses)].map(([key,label])=><Pressable key={key} accessibilityRole="tab"
            accessibilityState={{selected:status===key}}
            style={school?[styles.schoolFilter,status===key&&styles.schoolSelected]:[styles.filter,status===key&&styles.selected]}
            onPress={()=>setStatus(key)}>
            <Text style={school?[styles.schoolFilterLabel,status===key&&styles.schoolActiveLabel]:[styles.filterLabel,status===key&&styles.activeLabel]}>{label}</Text>
          </Pressable>)}
        </ScrollView>
        {error?<><Text style={styles.error}>{error}</Text><PrimaryButton title="Coba lagi" variant="secondary" onPress={()=>load()} disabled={busy}/></>:null}
      </View>}
      ListEmptyComponent={error?null:<Text accessibilityLiveRegion="polite" style={school?styles.schoolEmpty:styles.body}>
        {busy?'Memuat lamaran…':school&&!status?'Belum ada lamaran siswa.':'Belum ada lamaran pada status ini.'}
      </Text>}
      renderItem={({item})=>school?<SchoolApplicationCard item={item} onPress={()=>navigation.navigate('ApplicationDetail',{id:item.id})}/>:<Pressable accessibilityRole="button" style={({pressed})=>[styles.row,pressed&&styles.pressed]} onPress={()=>navigation.navigate('ApplicationDetail',{id:item.id})}>
        <View style={styles.mark}><AppIcon name="briefcase" size={21}/></View>
        <View style={styles.copy}>
          <Text style={styles.status}>{applicationStatuses[item.status_lamaran]}{item.legacy?' · Data lama':''}</Text>
          <Text numberOfLines={2} style={styles.title}>{item.vacancy.title}</Text><Text style={styles.body}>{item.vacancy.nama_industri}</Text>
          {mode!=='student'?<Text style={styles.body}>{item.profile?item.profile.nama_lengkap+' · '+item.profile.kelas:'Profil pelamar tidak tersedia melalui lamaran ini.'}</Text>:null}
          <Text style={styles.caption}>Dilamar {new Date(item.applied_at).toLocaleDateString('id-ID')} · Skor {item.match_rate.toFixed(2)}%</Text>
          {item.selection_note?<Text style={styles.caption}>Catatan seleksi tersedia di detail</Text>:null}
          {mode==='student'?<Text style={styles.manageLabel}>{item.can_withdraw?'Lihat detail atau tarik lamaran':'Lihat rincian dan riwayat'}</Text>:null}
        </View><AppIcon name="next" size={18} color={colors.textMuted}/>
      </Pressable>}
      ListFooterComponent={hasMore&&data.items.length>0?<PrimaryButton title="Muat berikutnya" onPress={()=>load(data.items.length)} loading={busy}/>:null}/>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content:{paddingHorizontal:spacing.lg,paddingTop:spacing.md,paddingBottom:spacing.xl},
  header:{gap:12,paddingBottom:8},
  filters:{flexDirection:'row',gap:20,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.border},
  filter:{minHeight:46,paddingVertical:12,justifyContent:'center',borderBottomWidth:2,borderColor:'transparent'},
  selected:{borderColor:colors.primary},
  filterLabel:{fontSize:13,color:colors.textSecondary},
  activeLabel:{color:colors.primary,fontWeight:'700'},
  row:{flexDirection:'row',alignItems:'flex-start',paddingVertical:18,gap:12,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.border},
  mark:{width:38,height:38,borderRadius:10,backgroundColor:colors.primaryLight,alignItems:'center',justifyContent:'center'},
  copy:{flex:1,gap:6},
  title:{fontSize:16,lineHeight:23,fontWeight:'600',color:colors.textPrimary},
  body:{fontSize:13,color:colors.textSecondary,lineHeight:21},
  caption:{fontSize:12,color:colors.textMuted,lineHeight:19},
  status:{fontSize:12,lineHeight:19,color:colors.primary,fontWeight:'600'},
  manageLabel:{fontSize:13,lineHeight:21,color:colors.primary,fontWeight:'600',marginTop:3},
  error:{color:colors.error,lineHeight:22},
  pressed:{opacity:0.65},
  schoolHeader:{gap:spacing.md,paddingBottom:spacing.md},
  schoolSummary:{
    flexDirection:'row',flexWrap:'wrap',gap:spacing.sm,padding:spacing.md,
    borderRadius:borderRadius['2xl'],backgroundColor:colors.primary,
  },
  schoolMetric:{flexBasis:74,flexGrow:1,minWidth:74,paddingVertical:spacing.xs},
  metricValue:{...typography.titleLarge,color:colors.white,fontVariant:['tabular-nums']},
  metricLabel:{...typography.bodyMedium,color:colors.onPrimaryMuted},
  schoolFilters:{flexDirection:'row',gap:spacing.sm},
  schoolFilter:{
    minHeight:44,paddingHorizontal:spacing.md,paddingVertical:spacing.sm,justifyContent:'center',
    borderRadius:borderRadius.full,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,
  },
  schoolSelected:{borderColor:colors.primary,backgroundColor:colors.primaryLight},
  schoolFilterLabel:{...typography.bodyMedium,fontWeight:'600'},
  schoolActiveLabel:{color:colors.primary},
  schoolCard:{
    gap:spacing.sm,marginBottom:spacing.sm,padding:spacing.md,backgroundColor:colors.surface,
    borderWidth:1,borderColor:colors.border,borderRadius:borderRadius.xl,
  },
  studentRow:{flexDirection:'row',alignItems:'center',gap:spacing.sm},
  studentIcon:{
    width:42,height:42,borderRadius:borderRadius.md,alignItems:'center',justifyContent:'center',
    backgroundColor:colors.primaryLight,
  },
  studentIdentity:{flex:1},
  studentName:{...typography.titleSmall,fontWeight:'700'},
  schoolVacancy:{paddingTop:spacing.xs},
  schoolCardFooter:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:spacing.sm},
  statusPill:{flexShrink:1,borderRadius:borderRadius.md,paddingHorizontal:spacing.sm,paddingVertical:spacing.xs,backgroundColor:colors.primaryLight},
  acceptedPill:{backgroundColor:colors.successBg},
  finishedPill:{backgroundColor:colors.surfaceElevated},
  statusPillLabel:{...typography.bodySmall,fontWeight:'600',color:colors.primary},
  acceptedLabel:{color:colors.successText},
  finishedLabel:{color:colors.textSecondary},
  schoolEmpty:{...typography.bodyMedium,padding:spacing.md,backgroundColor:colors.surface,borderRadius:borderRadius.lg},
});
