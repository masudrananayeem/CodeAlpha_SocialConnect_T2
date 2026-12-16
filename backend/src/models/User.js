import mongoose from 'mongoose';
const userSchema=new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:60}, username:{type:String,required:true,unique:true,lowercase:true,trim:true,minlength:3,maxlength:24,match:/^[a-z0-9_.]+$/},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true}, password:{type:String,required:true,select:false},
  avatar:{type:String,default:''}, coverImage:{type:String,default:''}, bio:{type:String,default:'Hey there! I am using SocialConnect.',maxlength:180},
  website:{type:String,default:''}, location:{type:String,default:''},
  followers:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}], following:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}],
  role:{type:String,enum:['user','admin'],default:'user'}, isActive:{type:Boolean,default:true}
},{timestamps:true});
userSchema.index({name:'text',username:'text'});
export default mongoose.model('User',userSchema);
