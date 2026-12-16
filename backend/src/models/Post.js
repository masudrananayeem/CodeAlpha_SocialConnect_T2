import mongoose from 'mongoose';
const postSchema=new mongoose.Schema({
  author:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
  content:{type:String,required:true,trim:true,maxlength:2000}, images:[{type:String}],
  likes:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}],
  commentsCount:{type:Number,default:0}, visibility:{type:String,enum:['public','followers'],default:'public'}, isArchived:{type:Boolean,default:false}
},{timestamps:true});
postSchema.index({createdAt:-1});
export default mongoose.model('Post',postSchema);
