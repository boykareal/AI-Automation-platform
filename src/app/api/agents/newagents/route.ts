import Agent from "@/models/agent.model";

export async function POST(req:Request){
    try {
        const body = await req.json();
        const {name,knowledgeBase,instructions,tools} = body;
        if(!name || !knowledgeBase || !instructions || !tools){
            return Response.json(
                {message:"send all credentials"},
                {status:400}
            )
        }

        const userId = req.user?._id

        const agent = await Agent.create({
            name,knowledgeBase,instructions,tools
        })

        return Response.json(
            {message:agent},
            {status:201}
        )
    } catch (error) {
        return Response.json({message:`Something went wrong while creating agent: ${error}`},
            {status:500}
        )
    }
}

export async function GET(req:Request){
    try {
        const userId = req.user?._id
        const agents=await Agent.find({
            userId  
        })

        return Response.json({message:agents},
            {status:200}
        )
    } catch (error) {
        return Response.json({message:`error occured while fetching agents: ${error}`},
            {status:500}
        )  
    }
}

