import React,{useCallback,useRef,useState} from 'react';
import {Text,View,FlatList,ScrollView,Pressable,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import api from '../../api/axiosClient';
import ScreenHeader from './ScreenHeader';
import PrimaryButton from './PrimaryButton';
import AppIcon from './AppIcon';
import { MatchBadge } from './MatchRing';
import EmptyState from './EmptyState';
import { SkeletonList } from './Skeleton';
import {applicationStatuses} from '../../utils/recruitment';
import {borderRadius,colors,spacing,surfaces,typography} from '../../utils/theme';

const summaryFields = [['total', 'Total lamaran'], ['pending', 'Menunggu'], ['accepted', 'Diterima']];
const industrySortOptions = [['match', 'Kecocokan tertinggi'], ['latest', 'Terbaru']];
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

function IndustryApplicationCard({ item, navigation }) {
  const preview = item.can_view_evidence && item.profile;
  return <View style={styles.schoolCard}>
    <Pressable accessibilityRole="button" accessibilityHint="Buka rincian lamaran"
      onPress={() => navigation.navigate('ApplicationDetail', { id: item.id })}
      style={({ pressed }) => [styles.candidateDetail, pressed && styles.pressed]}>
      <View style={styles.studentRow}>
        <View style={styles.studentIcon}><AppIcon name="user" size={21} /></View>
        <View style={styles.studentIdentity}>
          <Text style={styles.studentName}>{preview ? item.profile.nama_lengkap : item.vacancy.title}</Text>
          <Text style={styles.body}>{preview ? [item.profile.jurusan, item.profile.sekolah].filter(Boolean).join(' · ') : 'Profil pelamar tidak tersedia'}</Text>
        </View>
        <AppIcon name="next" size={18} color={colors.textMuted} />
      </View>
      {preview ? <Text style={styles.title}>{item.vacancy.title}</Text> : null}
      <View style={styles.schoolCardFooter}>
        <Text style={styles.status}>{applicationStatuses[item.status_lamaran]}{item.legacy ? ' · Data lama' : ''}</Text>
        <MatchBadge rate={item.match_rate} eligible={item.match_rate >= 80} />
      </View>
      <Text style={styles.caption}>Dilamar {applicationDate.format(new Date(item.applied_at))} · Skor {item.match_rate.toFixed(2)}%</Text>
      {item.selection_note ? <Text style={styles.caption}>Catatan seleksi tersedia di detail</Text> : null}
    </Pressable>
    {preview ? <PrimaryButton title="Lihat profil" variant="secondary"
      onPress={() => navigation.navigate('CandidateProfile', { id: item.id })} /> : null}
  </View>;
}

export default function ApplicationListScreen({navigation,route,mode='student',back=false,embedded=false}) {
  const [status,setStatus]=useState(''),[sort,setSort]=useState(mode==='industry'?'match':'latest'),[data,setData]=useState({items:[],summary:null}),[busy,setBusy]=useState(true),[error,setError]=useState(''),[hasMore,setHasMore]=useState(false);
  const school = mode === 'school';
  const generation=useRef(0),vacancyId=route.params?.vacancyId;
  const load=useCallback(async(offset=0)=>{
    const current=++generation.current;setBusy(true);setError('');if(!offset)setData(previous=>({...previous,items:[]}));
    try {
      const response=await api.get('/applications/'+(mode==='industry'?'industry':mode==='school'?'school':'mine'),{params:{offset,status:status||undefined,vacancyId,sort:mode==='industry'?sort:undefined}});
      if(current!==generation.current)return;
      setData(previous=>({...response.data,items:offset?[...previous.items,...response.data.items]:response.data.items}));setHasMore(response.data.items.length===20);
    } catch(failure){if(current===generation.current)setError(failure.message);}
    finally{if(current===generation.current)setBusy(false);}
  },[mode,status,vacancyId,sort]);
  useFocusEffect(useCallback(()=>{load();return()=>{generation.current++;};},[load]));
  return <SafeAreaView style={styles.safe} edges={embedded?[]:school?['top','left','right','bottom']:['top','left','right']}>
    {!embedded?<ScreenHeader title={mode==='industry'?'Pelamar':school?'Lamaran siswa':'Lamaran saya'} subtitle="Pantau status dan catatan seleksi." onBack={back?()=>navigation.goBack():undefined}/>:null}
    <FlatList data={data.items} keyExtractor={item=>String(item.id)} contentContainerStyle={styles.content} refreshing={busy} onRefresh={()=>load()}
      ListHeaderComponent={<View style={styles.header}>
        {data.summary?<View style={styles.summary}>
          {summaryFields.map(([key,label])=><View key={key} style={styles.metric}>
            <Text style={styles.metricValue}>{data.summary[key]}</Text>
            <Text style={styles.metricLabel}>{label}</Text>
          </View>)}
        </View>:null}
        {mode==='student'?<Text style={styles.body}>Buka lamaran untuk membaca catatan seleksi atau menarik lamaran yang masih aktif.</Text>:null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[['','Semua'],...Object.entries(applicationStatuses)].map(([key,label])=><Pressable key={key} accessibilityRole="tab"
            accessibilityState={{selected:status===key}}
            style={[surfaces.pill,status===key&&surfaces.selectedPill]}
            onPress={()=>setStatus(key)}>
            <Text style={[styles.filterLabel,status===key&&styles.activeLabel]}>{label}</Text>
          </Pressable>)}
        </ScrollView>
        {mode==='industry'?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {industrySortOptions.map(([key,label])=><Pressable key={key} accessibilityRole="tab"
            accessibilityState={{selected:sort===key}}
            style={[surfaces.pill,sort===key&&surfaces.selectedPill]}
            onPress={()=>setSort(key)}>
            <Text style={[styles.filterLabel,sort===key&&styles.activeLabel]}>{label}</Text>
          </Pressable>)}
        </ScrollView>:null}
        {error?<><Text style={styles.error}>{error}</Text><PrimaryButton title="Coba lagi" variant="secondary" onPress={()=>load()} disabled={busy}/></>:null}
      </View>}
      ListEmptyComponent={error?null:busy?<SkeletonList count={3} label="Memuat lamaran"/>:<EmptyState
        kind="application"
        title={!status?'Belum ada lamaran':'Tidak ada lamaran pada status ini'}
        description={!status?'Riwayat lamaran magang akan tampil rapi di sini setelah diajukan.':'Coba pilih status lain untuk melihat riwayat lamaran.'} />}
      renderItem={({item})=>school?<SchoolApplicationCard item={item} onPress={()=>navigation.navigate('ApplicationDetail',{id:item.id})}/>
        :mode==='industry'?<IndustryApplicationCard item={item} navigation={navigation}/>
        :<Pressable accessibilityRole="button" style={({pressed})=>[styles.row,pressed&&styles.pressed]} onPress={()=>navigation.navigate('ApplicationDetail',{id:item.id})}>
        <View style={styles.mark}><AppIcon name="briefcase" size={21}/></View>
        <View style={styles.copy}>
          <Text style={styles.status}>{applicationStatuses[item.status_lamaran]}{item.legacy?' · Data lama':''}</Text>
          <Text numberOfLines={2} style={styles.title}>{item.vacancy.title}</Text><Text style={styles.body}>{item.vacancy.nama_industri}</Text>
          <Text style={styles.caption}>Dilamar {new Date(item.applied_at).toLocaleDateString('id-ID')} · Skor {item.match_rate.toFixed(2)}%</Text>
          {item.selection_note?<Text style={styles.caption}>Catatan seleksi tersedia di detail</Text>:null}
          <Text style={styles.manageLabel}>{item.can_withdraw?'Lihat detail atau tarik lamaran':'Lihat rincian dan riwayat'}</Text>
        </View><AppIcon name="next" size={18} color={colors.textMuted}/>
      </Pressable>}
      ListFooterComponent={hasMore&&data.items.length>0?<PrimaryButton title="Muat berikutnya" onPress={()=>load(data.items.length)} loading={busy}/>:null}/>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content:{paddingHorizontal:spacing.lg,paddingTop:spacing.md,paddingBottom:spacing.xl},
  header:{gap:spacing.md,paddingBottom:spacing.md},
  filters:{flexDirection:'row',gap:spacing.sm},
  filterLabel:{...typography.control,color:colors.textSecondary},
  activeLabel:{color:colors.primary,fontWeight:'700'},
  row:{...surfaces.card,flexDirection:'row',alignItems:'flex-start',gap:spacing.sm,marginBottom:spacing.sm},
  mark:{...surfaces.icon,width:38,height:38},
  copy:{flex:1,gap:6},
  title:typography.titleSmall,
  body:typography.bodyMedium,
  caption:typography.bodySmall,
  status:{...typography.bodySmall,color:colors.primary,fontWeight:'700'},
  manageLabel:{...typography.control,color:colors.primary,marginTop:spacing.xs},
  error:{...typography.bodyMedium,color:colors.dangerText},
  pressed:{opacity:0.65},
  summary:{...surfaces.feature,flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
  metric:{flexBasis:74,flexGrow:1,minWidth:74,paddingVertical:spacing.xs},
  metricValue:{...typography.titleLarge,color:colors.white,fontVariant:['tabular-nums']},
  metricLabel:{...typography.bodyMedium,color:colors.onPrimaryMuted},
  schoolCard:{...surfaces.card,gap:spacing.sm,marginBottom:spacing.sm},
  candidateDetail:{gap:spacing.xs},
  studentRow:{flexDirection:'row',alignItems:'center',gap:spacing.sm},
  studentIcon:{...surfaces.icon,width:42,height:42},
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
});
