process CULTURE {
    input:
    val agent

    output:
    path "${agent.agent}.culture"

    script:
    """
    echo ${agent.agent} > ${agent.agent}.culture
    """
}
