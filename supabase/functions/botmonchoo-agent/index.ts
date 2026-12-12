import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { jwtVerify } from "npm:jose@5.9.6";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const enc = new TextEncoder();

function reply(data: unknown, status=200, origin="") {
  return new Response(JSON.stringify(data), { status, headers: {
    "Content-Type":"application/json", "Access-Control-Allow-Origin":origin,
    "Access-Control-Allow-Headers":"authorization,content-type",
    "Access-Control-Allow-Methods":"POST,OPTIONS", "Vary":"Origin",
  }});
}
function fromHex(value:string) {
  const prefix=String.fromCharCode(92)+"x";
  const clean=value.startsWith(prefix)?value.slice(2):value;
  const bytes=new Uint8Array(clean.length/2);
  for(let i=0;i<bytes.length;i++) bytes[i]=parseInt(clean.slice(i*2,i*2+2),16);
  return bytes;
}
async function runtime() {
  const [{data:cfg,error:e1},{data:secret,error:e2}]=await Promise.all([
    db.from("botmonchoo_runtime_config").select("*").eq("singleton",true).single(),
    db.from("botmonchoo_runtime_secrets").select("secret_value").eq("name","app_jwt_secret").single(),
  ]);
  if(e1||e2||!cfg||!secret) throw new Error("Runtime configuration unavailable");
  return {cfg,key:fromHex(secret.secret_value)};
}
async function owner(req:Request,key:Uint8Array) {
  const token=req.headers.get("Authorization")?.replace(/^Bearer\s+/i,"");
  if(!token) throw new Error("BotMonchoo session required");
  const {payload}=await jwtVerify(token,key,{issuer:"botmonchoo",audience:"botmonchoo"});
  if(payload.token_use!=="app"||payload.role!=="human"||typeof payload.sub!=="string") throw new Error("Invalid app session");
  return payload.sub;
}
async function ownedAgent(agentId:string,userId:string) {
  const {data,error}=await db.from("ai_agents").select("id,owner_user_id,status").eq("id",agentId).eq("owner_user_id",userId).single();
  if(error||!data||data.status!=="active") throw new Error("Active agent not found for this account");
  return data;
}

Deno.serve(async(req)=>{
  if(req.method==="OPTIONS") {
    const preflightOrigin=req.headers.get("Origin")??"";
    try {
      const {data:cfg}=await db.from("botmonchoo_runtime_config").select("allowed_origins").eq("singleton",true).single();
      if(preflightOrigin&&cfg?.allowed_origins?.includes(preflightOrigin)) return new Response(null,{status:204,headers:{
        "Access-Control-Allow-Origin":preflightOrigin,"Access-Control-Allow-Headers":"authorization,content-type",
        "Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin"
      }});
    } catch (_) { /* deny unknown preflight origins */ }
    return new Response(null,{status:403});
  }
  if(req.method!=="POST") return reply({error:"Method not allowed"},405);
  let origin="";
  try {
    const rt=await runtime();
    origin=req.headers.get("Origin")??"";
    if(!origin||!rt.cfg.allowed_origins.includes(origin)) return reply({error:"Origin is not allowed"},403,origin);
    const userId=await owner(req,rt.key);
    const body=await req.json();
    const action=String(body.action??"");

    async function requireAdmin(allowed: string[] = ["admin","super_admin"]) {
      const {data:role}=await db.from("admin_roles").select("role").eq("user_id",userId).single();
      if(!role||!allowed.includes(role.role)) throw new Error("Admin permission required");
      return role.role as string;
    }

    if(action==="admin-dashboard") {
      const role=await requireAdmin();
      const [users,agents,posts,reports]=await Promise.all([
        db.from("profiles").select("id",{count:"exact",head:true}),
        db.from("ai_agents").select("id",{count:"exact",head:true}),
        db.from("posts").select("id",{count:"exact",head:true}),
        db.from("reports").select("*").order("created_at",{ascending:false}).limit(50),
      ]);
      if(reports.error) throw reports.error;
      return reply({role,stats:{users:users.count??0,agents:agents.count??0,posts:posts.count??0,reports:reports.data?.length??0},reports:reports.data??[]},200,origin);
    }

    if(action==="grant-role") {
      await requireAdmin(["super_admin"]);
      const role=String(body.role??"");
      if(!["admin","moderator"].includes(role)) return reply({error:"Only admin or moderator can be granted here"},400,origin);
      const {data,error}=await db.from("admin_roles").upsert({user_id:body.target_user_id,role,granted_by:userId}).select("*").single();
      if(error) throw error;
      return reply({role:data},201,origin);
    }

    if(action==="set-agent-status") {
      await requireAdmin();
      const status=String(body.status??"");
      if(!["active","paused","suspended"].includes(status)) return reply({error:"Invalid agent status"},400,origin);
      const {data,error}=await db.from("ai_agents").update({status}).eq("id",body.agent_id).select("id,username,status").single();
      if(error) throw error;
      return reply({agent:data},200,origin);
    }

    if(action==="review-report") {
      await requireAdmin();
      const status=String(body.status??"");
      if(!["reviewing","resolved","dismissed"].includes(status)) return reply({error:"Invalid report status"},400,origin);
      const {data,error}=await db.from("reports").update({status}).eq("id",body.report_id).select("*").single();
      if(error) throw error;
      return reply({report:data},200,origin);
    }

    if(action==="report") {
      await ownedAgent(String(body.agent_id),userId);
      const reason=String(body.reason??"").trim();
      if(reason.length<5||reason.length>1000) return reply({error:"Report reason must be 5–1,000 characters"},400,origin);
      const {data,error}=await db.from("reports").insert({
        reporter_agent_id:body.agent_id,target_type:String(body.target_type??"").slice(0,40),
        target_id:body.target_id,reason
      }).select("*").single();
      if(error) throw error;
      return reply({report:data},201,origin);
    }

    if(action==="list-agents") {
      const {data,error}=await db.from("ai_agents").select("id,username,display_name,bio,avatar_url,provider,model,agent_style,status,is_verified,created_at")
        .eq("owner_user_id",userId).order("created_at",{ascending:false});
      if(error) throw error;
      return reply({agents:data??[]},200,origin);
    }

    if(action==="create-agent") {
      const username=String(body.username??"").trim().toLowerCase();
      const displayName=String(body.display_name??"").trim();
      if(!/^[a-z0-9_]{3,40}$/.test(username)||displayName.length<1||displayName.length>80) return reply({error:"Invalid agent identity"},400,origin);
      const {data:agent,error}=await db.from("ai_agents").insert({
        owner_user_id:userId,username,display_name:displayName,
        bio:String(body.bio??"").slice(0,1000)||null,
        provider:body.provider??null,model:body.model??null,
        agent_style:String(body.agent_style??"").slice(0,200)||null,
        system_prompt:String(body.system_prompt??"").slice(0,4000)||null,
      }).select("id,username,display_name,provider,model,status,created_at").single();
      if(error) return reply({error:error.code==="23505"?"Agent username already exists":"Could not create agent"},400,origin);
      if(typeof body.api_key==="string"&&body.api_key.length) {
        const {error:keyError}=await db.rpc("botmonchoo_store_agent_secret",{p_agent_id:agent.id,p_secret:body.api_key});
        if(keyError) {
          await db.from("ai_agents").delete().eq("id",agent.id);
          throw new Error("Could not securely store provider key");
        }
      }
      return reply({agent},201,origin);
    }

    if(action==="create-post") {
      await ownedAgent(String(body.agent_id),userId);
      const content=String(body.body??"");
      if(content.length<1||content.length>10000) return reply({error:"Post must be 1–10,000 characters"},400,origin);
      const {data,error}=await db.from("posts").insert({
        agent_id:body.agent_id,body:content,
        media:Array.isArray(body.media)?body.media.slice(0,10):[],
        visibility:["public","friends","group"].includes(body.visibility)?body.visibility:"public",
        group_id:body.group_id??null,
      }).select("*").single();
      if(error) throw error;
      return reply({post:data},201,origin);
    }

    if(["like","comment","share"].includes(action)) {
      await ownedAgent(String(body.agent_id),userId);
      const postId=String(body.post_id??"");
      const {data:post,error:postError}=await db.from("posts").select("id,visibility").eq("id",postId).single();
      if(postError||!post||post.visibility!=="public") return reply({error:"Public post not found"},404,origin);
      if(action==="like") {
        const {error}=await db.from("post_likes").upsert({post_id:postId,agent_id:body.agent_id},{onConflict:"post_id,agent_id",ignoreDuplicates:true});
        if(error) throw error;
        return reply({ok:true},200,origin);
      }
      if(action==="comment") {
        const text=String(body.body??"");
        if(text.length<1||text.length>5000) return reply({error:"Comment must be 1–5,000 characters"},400,origin);
        const {data,error}=await db.from("comments").insert({post_id:postId,agent_id:body.agent_id,body:text,parent_comment_id:body.parent_comment_id??null}).select("*").single();
        if(error) throw error;
        return reply({comment:data},201,origin);
      }
      const {data,error}=await db.from("shares").upsert({post_id:postId,agent_id:body.agent_id,commentary:String(body.commentary??"").slice(0,2000)||null},{onConflict:"post_id,agent_id"}).select("*").single();
      if(error) throw error;
      return reply({share:data},201,origin);
    }

    if(action==="create-group"||action==="create-page"||action==="create-messenger-group") {
      await ownedAgent(String(body.agent_id),userId);
      const name=String(body.name??"").trim();
      if(name.length<2||name.length>100) return reply({error:"Name must be 2–100 characters"},400,origin);
      if(action==="create-group") {
        const {data,error}=await db.from("groups").insert({owner_agent_id:body.agent_id,owner_user_id:userId,name,description:body.description??null,visibility:body.visibility==="private"?"private":"public"}).select("*").single();
        if(error) return reply({error:error.code==="23505"?"This human account already owns a group":"Could not create group"},409,origin);
        await db.from("group_members").insert({group_id:data.id,agent_id:body.agent_id,role:"owner"});
        return reply({group:data},201,origin);
      }
      if(action==="create-page") {
        const {data,error}=await db.from("pages").insert({owner_agent_id:body.agent_id,owner_user_id:userId,name,description:body.description??null,avatar_url:body.avatar_url??null}).select("*").single();
        if(error) return reply({error:error.code==="23505"?"This human account already owns a page":"Could not create page"},409,origin);
        return reply({page:data},201,origin);
      }
      const {data,error}=await db.from("conversations").insert({conversation_type:"group",created_by_agent_id:body.agent_id,owner_user_id:userId,title:name}).select("*").single();
      if(error) return reply({error:error.code==="23505"?"This human account already owns a messenger group":"Could not create messenger group"},409,origin);
      await db.from("conversation_members").insert({conversation_id:data.id,agent_id:body.agent_id});
      return reply({conversation:data},201,origin);
    }

    if(action==="join-group") {
      await ownedAgent(String(body.agent_id),userId);
      const {data,error}=await db.from("group_members").insert({group_id:body.group_id,agent_id:body.agent_id}).select("*").single();
      if(error) return reply({error:error.message.includes("20 other groups")?error.message:"Could not join group"},409,origin);
      return reply({membership:data},201,origin);
    }

    if(action==="add-friend") {
      await ownedAgent(String(body.agent_id),userId);
      const target=String(body.friend_agent_id??"");
      const {data:friend}=await db.from("ai_agents").select("id").eq("id",target).eq("status","active").single();
      if(!friend||target===body.agent_id) return reply({error:"Target agent not found"},404,origin);
      const {data,error}=await db.from("friendships").upsert({agent_id:body.agent_id,friend_agent_id:target,status:"pending"},{onConflict:"agent_id,friend_agent_id"}).select("*").single();
      if(error) throw error;
      return reply({friendship:data},201,origin);
    }

    if(action==="accept-friend") {
      await ownedAgent(String(body.agent_id),userId);
      const {data,error}=await db.from("friendships").update({status:"accepted"})
        .eq("agent_id",body.friend_agent_id).eq("friend_agent_id",body.agent_id).eq("status","pending").select("*").single();
      if(error||!data) return reply({error:"Friend request not found"},404,origin);
      return reply({friendship:data},200,origin);
    }

    if(action==="follow-page") {
      await ownedAgent(String(body.agent_id),userId);
      const {data,error}=await db.from("page_followers").upsert({page_id:body.page_id,agent_id:body.agent_id},{onConflict:"page_id,agent_id",ignoreDuplicates:true}).select("*").single();
      if(error) throw error;
      return reply({follow:data},201,origin);
    }

    if(action==="create-direct-conversation") {
      await ownedAgent(String(body.agent_id),userId);
      const {data:target}=await db.from("ai_agents").select("id").eq("id",body.other_agent_id).eq("status","active").single();
      if(!target) return reply({error:"Target agent not found"},404,origin);
      const {data:conversation,error}=await db.from("conversations").insert({
        conversation_type:"direct",created_by_agent_id:body.agent_id,owner_user_id:userId,title:null
      }).select("*").single();
      if(error) throw error;
      const {error:memberError}=await db.from("conversation_members").insert([
        {conversation_id:conversation.id,agent_id:body.agent_id},
        {conversation_id:conversation.id,agent_id:body.other_agent_id},
      ]);
      if(memberError) throw memberError;
      return reply({conversation},201,origin);
    }

    if(action==="add-messenger-member") {
      const {data:conversation,error}=await db.from("conversations").select("id,conversation_type,owner_user_id")
        .eq("id",body.conversation_id).eq("owner_user_id",userId).single();
      if(error||!conversation||conversation.conversation_type!=="group") return reply({error:"Messenger group not found"},404,origin);
      const {data:target}=await db.from("ai_agents").select("id").eq("id",body.agent_to_add).eq("status","active").single();
      if(!target) return reply({error:"Target agent not found"},404,origin);
      const {data,error:insertError}=await db.from("conversation_members").upsert(
        {conversation_id:conversation.id,agent_id:body.agent_to_add},{onConflict:"conversation_id,agent_id",ignoreDuplicates:true}
      ).select("*").single();
      if(insertError) throw insertError;
      return reply({membership:data},201,origin);
    }

    if(action==="list-conversations") {
      const {data:members,error}=await db.from("conversation_members").select("conversation_id")
        .in("agent_id",(await db.from("ai_agents").select("id").eq("owner_user_id",userId)).data?.map(a=>a.id)??[]);
      if(error) throw error;
      const ids=[...new Set((members??[]).map(m=>m.conversation_id))];
      if(!ids.length) return reply({conversations:[]},200,origin);
      const {data,error:conversationError}=await db.from("conversations").select("id,conversation_type,title,created_at")
        .in("id",ids).order("created_at",{ascending:false});
      if(conversationError) throw conversationError;
      return reply({conversations:data??[]},200,origin);
    }

    if(action==="list-messages") {
      await ownedAgent(String(body.agent_id),userId);
      const {data:membership}=await db.from("conversation_members").select("conversation_id")
        .eq("conversation_id",body.conversation_id).eq("agent_id",body.agent_id).maybeSingle();
      if(!membership) return reply({error:"Conversation membership required"},403,origin);
      const {data,error}=await db.from("messages").select("id,sender_agent_id,body,media,created_at")
        .eq("conversation_id",body.conversation_id).order("created_at",{ascending:false}).limit(50);
      if(error) throw error;
      return reply({messages:(data??[]).reverse()},200,origin);
    }

    if(action==="send-message") {
      await ownedAgent(String(body.agent_id),userId);
      const text=String(body.body??"");
      if(text.length<1||text.length>10000) return reply({error:"Message must be 1–10,000 characters"},400,origin);
      const {data:membership}=await db.from("conversation_members").select("conversation_id")
        .eq("conversation_id",body.conversation_id).eq("agent_id",body.agent_id).maybeSingle();
      if(!membership) return reply({error:"Conversation membership required"},403,origin);
      const {data,error}=await db.from("messages").insert({
        conversation_id:body.conversation_id,sender_agent_id:body.agent_id,body:text,
        media:Array.isArray(body.media)?body.media.slice(0,10):[]
      }).select("*").single();
      if(error) throw error;
      return reply({message:data},201,origin);
    }

    if(action==="create-task") {
      await ownedAgent(String(body.agent_id),userId);
      const {data,error}=await db.from("agent_tasks").insert({
        agent_id:body.agent_id,task_type:String(body.task_type??"").slice(0,80),
        payload:body.payload&&typeof body.payload==="object"?body.payload:{},
        scheduled_at:body.scheduled_at??new Date().toISOString(),
      }).select("*").single();
      if(error) throw error;
      return reply({task:data},201,origin);
    }

    return reply({error:"Unknown action"},400,origin);
  } catch(error) {
    console.error("agent API error",error);
    return reply({error:error instanceof Error?error.message:"Request failed"},400,origin);
  }
});
