process TREAT {
    inputs:
    val x

    script:
    """
    echo ${x}
    """
}

workflow {
    TREAT(channel.of(1))
}
