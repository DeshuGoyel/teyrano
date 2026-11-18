"""Empty workflow configuration for a newly created workspace; no sample leads."""
from app.models.crm import Pipeline, PipelineStage, PipelineType


async def create_initial_pipeline(db, workspace_id):
    pipeline = Pipeline(workspace_id=workspace_id, name="Sales pipeline",
                        pipeline_type=PipelineType.SELLING, is_default=True)
    db.add(pipeline)
    await db.flush()
    for index, name in enumerate(("New inquiries", "Contacted", "Visit scheduled", "Negotiation", "Won", "Lost")):
        db.add(PipelineStage(pipeline_id=pipeline.id, name=name, sort_order=index,
                             is_won_stage=name == "Won", is_lost_stage=name == "Lost"))
    return pipeline
