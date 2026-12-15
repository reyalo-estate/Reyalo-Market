export const accountIndexes = ['email','phone'].map(field=>({
  key:{[field]:1},
  options:{name:field+'_provided_unique',unique:true,partialFilterExpression:{[field]:{$type:'string',$gt:''}}}
}));
