// Transfer days were ignored in v1, so preserve the original cost as one day.
export function migrateDraft(draft){
 if(!draft||typeof draft!=='object'||(draft.schemaVersion!=null&&draft.schemaVersion!==1))return draft;
 return {...draft,schemaVersion:2,items:Array.isArray(draft.items)?draft.items.map(item=>item?.type==='transport'&&item.service!=='full'?{...item,days:1}:item):draft.items};
}
