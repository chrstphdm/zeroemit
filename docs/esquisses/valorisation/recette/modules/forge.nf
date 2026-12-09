process FORGE {
    input:
    path metals

    output:
    path 'catalyst.json'

    script:
    """
    cat ${metals} > catalyst.json
    """
}
