import { authOptions } from "@/lib/auth";
import { connectedToDatabase } from "@/lib/db"
import Video, { IVideo } from "@/models/Video";
import { getServerSession } from "next-auth";
import { transform } from "next/dist/build/swc/generated-native";


export async function GET() {
  try {
      await connectedToDatabase();
      const videos = await Video.find({}).sort({createdAt:-1}).lean();
      if(!videos || videos.length === 0) {
          return Response.json({ error: "No videos found" }, { status: 404 });
      }
      return Response.json(videos);
   } catch (error) {
       return Response.json({error:"Internal Server Error"}, { status: 500 })
   }
}

export async function POST(request: Request) {
  try {
    const session= await getServerSession(authOptions)
    if(!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectedToDatabase();
    const body:IVideo = await request.json();
    if(!body.videoUrl || !body.title || !body.description) {
        return Response.json({ error: "Missing required fields" }, { status: 422 });
    }
    const videoData= {
        ...body,
        controls: body?.controls ?? true,
        transformation: {
            height: 1920,
            width: 1080,
            quality: body?.transformation?.quality ?? 100,
        }
    }
    const newVideo = await Video.create(videoData);
    return Response.json(newVideo, { status: 201 });
   
  } catch (error) {
      return Response.json({ error: "Failed to create video" }, { status: 500 });
  }
}